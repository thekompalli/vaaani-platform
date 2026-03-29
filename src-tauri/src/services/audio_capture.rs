//! WASAPI loopback audio capture service for Windows
//! Captures system audio and resamples to 16kHz mono for ASR

use crate::state::AudioFrame;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use thiserror::Error;
use tokio::sync::mpsc;
use tracing::{error, info, warn};

#[derive(Error, Debug)]
pub enum AudioCaptureError {
    #[error("WASAPI error: {0}")]
    Wasapi(String),
    #[error("No audio device found")]
    NoDevice,
    #[error("Channel closed")]
    ChannelClosed,
    #[error("Already capturing")]
    AlreadyCapturing,
}

pub struct AudioCaptureService {
    is_running: Arc<AtomicBool>,
    stop_signal: Arc<AtomicBool>,
}

impl AudioCaptureService {
    pub fn new() -> Self {
        Self {
            is_running: Arc::new(AtomicBool::new(false)),
            stop_signal: Arc::new(AtomicBool::new(false)),
        }
    }

    pub fn is_running(&self) -> bool {
        self.is_running.load(Ordering::SeqCst)
    }

    /// Start capturing audio in a background thread
    /// Returns a receiver for audio frames (16kHz mono i16)
    pub fn start(&self) -> Result<mpsc::Receiver<AudioFrame>, AudioCaptureError> {
        if self.is_running.load(Ordering::SeqCst) {
            return Err(AudioCaptureError::AlreadyCapturing);
        }

        self.stop_signal.store(false, Ordering::SeqCst);
        self.is_running.store(true, Ordering::SeqCst);

        // Bounded channel with backpressure - drop oldest if full
        // Increase buffer to 100 frames (~10 seconds) to handle network jitter
        let (tx, rx) = mpsc::channel::<AudioFrame>(100);

        let is_running = self.is_running.clone();
        let stop_signal = self.stop_signal.clone();

        // Spawn the capture thread
        std::thread::spawn(move || {
            if let Err(e) = run_capture_loop(tx, stop_signal.clone()) {
                error!("Audio capture error: {}", e);
            }
            is_running.store(false, Ordering::SeqCst);
            info!("Audio capture stopped");
        });

        Ok(rx)
    }

    pub fn stop(&self) {
        self.stop_signal.store(true, Ordering::SeqCst);
    }
}

impl Default for AudioCaptureService {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(windows)]
fn run_capture_loop(
    tx: mpsc::Sender<AudioFrame>,
    stop_signal: Arc<AtomicBool>,
) -> Result<(), AudioCaptureError> {
    use std::collections::VecDeque;
    use wasapi::{DeviceEnumerator, Direction, StreamMode, WasapiError};
    use windows::Win32::System::Com::{CoInitializeEx, COINIT_MULTITHREADED};

    // Initialize COM for this thread
    unsafe {
        let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
    }

    info!("Initializing WASAPI loopback capture...");

    // Get default audio render device for loopback
    let enumerator = DeviceEnumerator::new()
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    let device = enumerator
        .get_default_device(&Direction::Render)
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    let mut audio_client = device
        .get_iaudioclient()
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    // Get the mix format
    let format = audio_client
        .get_mixformat()
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    let source_sample_rate = format.get_samplespersec() as usize;
    let source_channels = format.get_nchannels() as usize;
    let bits_per_sample = format.get_bitspersample();

    info!(
        "Source format: {}Hz, {} channels, {} bits",
        source_sample_rate, source_channels, bits_per_sample
    );

    // Get device period for buffer sizing
    let (_, min_period) = audio_client
        .get_device_period()
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    // Initialize for loopback capture with events
    // Using render device with capture direction enables loopback
    let mode = StreamMode::EventsShared {
        autoconvert: true,
        buffer_duration_hns: min_period,
    };

    audio_client
        .initialize_client(&format, &Direction::Capture, &mode)
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    let capture_client = audio_client
        .get_audiocaptureclient()
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    let event_handle = audio_client
        .set_get_eventhandle()
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    audio_client
        .start_stream()
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    info!("Audio capture started");

    // Resampling state
    const TARGET_SAMPLE_RATE: usize = 16000;
    let resample_ratio = TARGET_SAMPLE_RATE as f64 / source_sample_rate as f64;

    // Accumulator for resampled samples
    let mut resampled_buffer: Vec<i16> = Vec::with_capacity(TARGET_SAMPLE_RATE / 10); // ~100ms buffer
    let chunk_size = (TARGET_SAMPLE_RATE * 100) / 1000; // 100ms = 1600 samples at 16kHz

    // Sample queue for reading from device
    let mut sample_queue: VecDeque<u8> = VecDeque::new();

    while !stop_signal.load(Ordering::SeqCst) {
        // Wait for audio data
        if event_handle.wait_for_event(100).is_err() {
            continue;
        }

        // Read available frames into deque
        match capture_client.read_from_device_to_deque(&mut sample_queue) {
            Ok(_) => {
                if sample_queue.is_empty() {
                    continue;
                }

                // Drain all available samples
                let frames: Vec<u8> = sample_queue.drain(..).collect();

                // Convert to mono 16-bit and resample
                let mono_samples = convert_to_mono_i16(&frames, source_channels, bits_per_sample);
                let resampled = simple_resample(&mono_samples, resample_ratio);
                resampled_buffer.extend(resampled);

                // Send chunks of ~100ms (1600 samples at 16kHz)
                while resampled_buffer.len() >= chunk_size {
                    let chunk: Vec<i16> = resampled_buffer.drain(..chunk_size).collect();
                    let frame = AudioFrame { samples: chunk };

                    // Try to send, drop if channel is full (backpressure)
                    if tx.try_send(frame).is_err() {
                        warn!("Audio channel full, dropping frame");
                    }
                }
            }
            Err(e) => {
                error!("Error reading audio: {}", e);
                break;
            }
        }
    }

    audio_client
        .stop_stream()
        .map_err(|e: WasapiError| AudioCaptureError::Wasapi(e.to_string()))?;

    Ok(())
}

#[cfg(not(windows))]
fn run_capture_loop(
    _tx: mpsc::Sender<AudioFrame>,
    stop_signal: Arc<AtomicBool>,
) -> Result<(), AudioCaptureError> {
    // Stub for non-Windows platforms
    warn!("Audio capture is only supported on Windows");
    while !stop_signal.load(Ordering::SeqCst) {
        std::thread::sleep(std::time::Duration::from_millis(100));
    }
    Ok(())
}

/// Convert raw audio bytes to mono i16 samples
fn convert_to_mono_i16(data: &[u8], channels: usize, bits_per_sample: u16) -> Vec<i16> {
    match bits_per_sample {
        16 => {
            // 16-bit PCM
            let samples: Vec<i16> = data
                .chunks_exact(2)
                .map(|b| i16::from_le_bytes([b[0], b[1]]))
                .collect();

            // Downmix to mono
            samples
                .chunks(channels)
                .map(|frame| {
                    let sum: i32 = frame.iter().map(|&s| s as i32).sum();
                    (sum / channels as i32) as i16
                })
                .collect()
        }
        32 => {
            // 32-bit float
            let samples: Vec<f32> = data
                .chunks_exact(4)
                .map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]]))
                .collect();

            // Downmix to mono and convert to i16
            samples
                .chunks(channels)
                .map(|frame| {
                    let sum: f32 = frame.iter().sum();
                    let mono = sum / channels as f32;
                    (mono.clamp(-1.0, 1.0) * 32767.0) as i16
                })
                .collect()
        }
        _ => {
            warn!("Unsupported bits per sample: {}", bits_per_sample);
            Vec::new()
        }
    }
}

/// Simple linear resampling
fn simple_resample(samples: &[i16], ratio: f64) -> Vec<i16> {
    if (ratio - 1.0).abs() < 0.001 {
        return samples.to_vec();
    }

    let output_len = (samples.len() as f64 * ratio) as usize;
    let mut output = Vec::with_capacity(output_len);

    for i in 0..output_len {
        let src_pos = i as f64 / ratio;
        let src_idx = src_pos as usize;
        let frac = src_pos - src_idx as f64;

        if src_idx + 1 < samples.len() {
            // Linear interpolation
            let s0 = samples[src_idx] as f64;
            let s1 = samples[src_idx + 1] as f64;
            let interpolated = s0 + (s1 - s0) * frac;
            output.push(interpolated as i16);
        } else if src_idx < samples.len() {
            output.push(samples[src_idx]);
        }
    }

    output
}
