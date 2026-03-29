//! WebSocket client for sherpa-onnx streaming ASR server

use crate::state::{AudioFrame, TranscriptEvent};
use futures_util::{SinkExt, StreamExt};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;
use thiserror::Error;
use tokio::sync::mpsc;
use tokio::time::{interval, Instant};
use tokio_tungstenite::{connect_async, tungstenite::Message};
use tracing::{error, info, warn};

/// How long to wait after the last partial before finalizing (in milliseconds)
const SILENCE_TIMEOUT_MS: u64 = 500; // 0.5 seconds for real-time feel

#[derive(Error, Debug)]
pub enum AsrError {
    #[error("Connection error: {0}")]
    Connection(String),
    #[error("WebSocket error: {0}")]
    WebSocket(String),
    #[error("Already connected")]
    AlreadyConnected,
    #[error("Not connected")]
    NotConnected,
}

pub struct AsrClient {
    is_connected: Arc<AtomicBool>,
    stop_signal: Arc<AtomicBool>,
}

impl AsrClient {
    pub fn new() -> Self {
        Self {
            is_connected: Arc::new(AtomicBool::new(false)),
            stop_signal: Arc::new(AtomicBool::new(false)),
        }
    }

    pub fn is_connected(&self) -> bool {
        self.is_connected.load(Ordering::SeqCst)
    }

    /// Connect to the ASR server and start streaming
    /// Takes a receiver for audio frames and returns a receiver for transcript events
    pub async fn connect(
        &self,
        address: &str,
        mut audio_rx: mpsc::Receiver<AudioFrame>,
    ) -> Result<mpsc::Receiver<TranscriptEvent>, AsrError> {
        if self.is_connected.load(Ordering::SeqCst) {
            return Err(AsrError::AlreadyConnected);
        }

        self.stop_signal.store(false, Ordering::SeqCst);

        let url = format!("ws://{}", address);
        info!("Connecting to ASR server at {}", url);

        let (ws_stream, _) = connect_async(&url)
            .await
            .map_err(|e| AsrError::Connection(e.to_string()))?;

        let (mut ws_tx, mut ws_rx) = ws_stream.split();

        self.is_connected.store(true, Ordering::SeqCst);
        info!("Connected to ASR server");

        let (transcript_tx, transcript_rx) = mpsc::channel::<TranscriptEvent>(64);
        let is_connected = self.is_connected.clone();
        let stop_signal = self.stop_signal.clone();

        // Spawn task to send audio frames
        let stop_signal_send = stop_signal.clone();
        let is_connected_send = is_connected.clone();
        tokio::spawn(async move {
            while !stop_signal_send.load(Ordering::SeqCst) {
                match audio_rx.recv().await {
                    Some(frame) => {
                        // Convert i16 samples to float32 (sherpa-onnx expects float32)
                        // Normalize to [-1.0, 1.0] range
                        let bytes: Vec<u8> = frame
                            .samples
                            .iter()
                            .flat_map(|&s| {
                                let f = s as f32 / 32768.0;
                                f.to_le_bytes()
                            })
                            .collect();

                        if let Err(e) = ws_tx.send(Message::Binary(bytes.into())).await {
                            error!("Failed to send audio to ASR: {}", e);
                            break;
                        }
                    }
                    None => {
                        info!("Audio channel closed");
                        break;
                    }
                }
            }

            // Send close message
            let _ = ws_tx.send(Message::Close(None)).await;
            is_connected_send.store(false, Ordering::SeqCst);
            info!("ASR send task stopped");
        });

        // Spawn task to receive transcripts
        tokio::spawn(async move {
            let mut current_segment: i64 = 0;
            let mut last_text = String::new();
            let mut dedup_previous_norm = String::new();
            let mut sequence_id: u64 = 0;
            let mut last_activity = Instant::now();
            let mut silence_check = interval(Duration::from_millis(100)); // Check every 100ms

            loop {
                if stop_signal.load(Ordering::SeqCst) {
                    break;
                }

                tokio::select! {
                    // Check for silence timeout
                    _ = silence_check.tick() => {
                        // If we have pending text and enough time has passed, finalize it
                        if !last_text.is_empty() && last_activity.elapsed() >= Duration::from_millis(SILENCE_TIMEOUT_MS) {
                            info!("Silence timeout - finalizing segment {}: {}", current_segment, last_text);
                            sequence_id += 1;
                            let final_event = TranscriptEvent {
                                id: sequence_id,
                                text: last_text.clone(),
                                is_final: true,
                            };
                            if transcript_tx.send(final_event).await.is_err() {
                                break;
                            }
                            dedup_previous_norm = normalize_text(&last_text);
                            last_text.clear();
                            current_segment += 1; // Move to next segment
                        }
                    }

                    // Handle incoming WebSocket messages
                    msg = ws_rx.next() => {
                        match msg {
                            Some(Ok(Message::Text(text))) => {
                                last_activity = Instant::now(); // Reset timeout

                                // Parse sherpa-onnx response
                                match parse_asr_response_raw(&text) {
                                    Some((segment, raw_text)) => {
                                        // Check for segment change from ASR server
                                        if segment > current_segment {
                                            // Finalize previous segment
                                            if !last_text.is_empty() {
                                                info!("Finalizing segment {}: {}", current_segment, last_text);
                                                sequence_id += 1;
                                                let final_event = TranscriptEvent {
                                                    id: sequence_id,
                                                    text: last_text.clone(),
                                                    is_final: true,
                                                };
                                                if transcript_tx.send(final_event).await.is_err() {
                                                    break;
                                                }

                                                // Store normalized version of the finalized text for deduplication
                                                dedup_previous_norm = normalize_text(&last_text);
                                            } else {
                                                dedup_previous_norm.clear();
                                            }
                                            current_segment = segment;
                                            last_text.clear();
                                        }

                                        // Apply deduplication
                                        let mut clean_text = raw_text.clone();
                                        if !dedup_previous_norm.is_empty() {
                                            let raw_norm = normalize_text(&raw_text);

                                            // Find overlap between Suffix of Previous and Prefix of Current
                                            let overlap_len = get_overlap_len(&dedup_previous_norm, &raw_norm);

                                            // If significant overlap found (> 3 chars to avoid noise)
                                            if overlap_len > 3 {
                                                // Map normalized overlap length back to raw string index
                                                let strip_index = map_norm_len_to_raw_len(&raw_text, overlap_len);

                                                if strip_index < raw_text.len() {
                                                    clean_text = raw_text[strip_index..].to_string();
                                                    // Ensure clean start
                                                    clean_text = clean_text.trim_start_matches(|c: char| !c.is_alphanumeric()).to_string();

                                                    if !clean_text.is_empty() {
                                                        clean_text.insert(0, ' ');
                                                    }
                                                    info!("Deduplicated (overlap {}): '{}' -> '{}'", overlap_len, raw_text, clean_text);
                                                }
                                            }
                                        }

                                        last_text = raw_text; // Store RAW text for next finalization

                                        // Send cleaned text as partial
                                        if !clean_text.trim().is_empty() {
                                            sequence_id += 1;
                                            let event = TranscriptEvent {
                                                id: sequence_id,
                                                text: clean_text,
                                                is_final: false,
                                            };

                                            if transcript_tx.send(event).await.is_err() {
                                                warn!("Transcript receiver dropped");
                                                break;
                                            }
                                        }
                                    }
                                    None => {
                                        warn!("Failed to parse ASR response: {}", text);
                                    }
                                }
                            }
                            Some(Ok(Message::Close(_))) => {
                                info!("ASR server closed connection");
                                // Finalize any pending text before closing
                                if !last_text.is_empty() {
                                    sequence_id += 1;
                                    let final_event = TranscriptEvent {
                                        id: sequence_id,
                                        text: last_text.clone(),
                                        is_final: true,
                                    };
                                    let _ = transcript_tx.send(final_event).await;
                                }
                                break;
                            }
                            Some(Err(e)) => {
                                error!("ASR WebSocket error: {}", e);
                                break;
                            }
                            None => {
                                info!("ASR WebSocket stream ended");
                                // Finalize any pending text before ending
                                if !last_text.is_empty() {
                                    sequence_id += 1;
                                    let final_event = TranscriptEvent {
                                        id: sequence_id,
                                        text: last_text.clone(),
                                        is_final: true,
                                    };
                                    let _ = transcript_tx.send(final_event).await;
                                }
                                break;
                            }
                            _ => {}
                        }
                    }
                }
            }
            is_connected.store(false, Ordering::SeqCst);
            info!("ASR receive task stopped");
        });

        Ok(transcript_rx)
    }

    pub fn disconnect(&self) {
        self.stop_signal.store(true, Ordering::SeqCst);
        self.is_connected.store(false, Ordering::SeqCst);
    }
}

impl Default for AsrClient {
    fn default() -> Self {
        Self::new()
    }
}

fn normalize_text(text: &str) -> String {
    text.chars()
        .filter(|c| c.is_alphanumeric())
        .flat_map(|c| c.to_lowercase())
        .collect()
}

/// Find length of overlap where Suffix of s1 == Prefix of s2
fn get_overlap_len(s1: &str, s2: &str) -> usize {
    let min_len = std::cmp::min(s1.len(), s2.len());
    // Greedy search from largest possible overlap down to 1
    for len in (1..=min_len).rev() {
        if s1.ends_with(&s2[..len]) {
            return len;
        }
    }
    0
}

/// Calculate how many bytes of raw string correspond to norm_len normalized chars
fn map_norm_len_to_raw_len(raw: &str, norm_len: usize) -> usize {
    let mut current_norm = 0;
    for (idx, c) in raw.char_indices() {
        if c.is_alphanumeric() {
            current_norm += 1;
        }
        if current_norm == norm_len {
            // Include this character's bytes
            return idx + c.len_utf8(); 
        }
    }
    raw.len()
}

/// Parse raw ASR response
fn parse_asr_response_raw(text: &str) -> Option<(i64, String)> {
    if let Ok(json) = serde_json::from_str::<serde_json::Value>(text) {
        let transcript_text = json
            .get("text")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();

        let segment = json
            .get("segment")
            .and_then(|v| v.as_i64())
            .unwrap_or(0);

        if transcript_text.is_empty() {
            return None;
        }

        return Some((segment, transcript_text));
    }

    None
}
