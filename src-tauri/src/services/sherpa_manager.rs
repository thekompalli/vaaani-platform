//! Sherpa-onnx server manager
//! Handles spawning and managing the local ASR server process

use directories::ProjectDirs;
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use thiserror::Error;
use tracing::{error, info, warn};

#[derive(Error, Debug)]
pub enum SherpaError {
    #[error("Failed to spawn server: {0}")]
    SpawnFailed(String),
    #[error("Server not found at {0}")]
    NotFound(String),
    #[error("Failed to download: {0}")]
    DownloadFailed(String),
}

pub struct SherpaManager {
    process: Mutex<Option<Child>>,
    port: u16,
}

impl SherpaManager {
    pub fn new(port: u16) -> Self {
        Self {
            process: Mutex::new(None),
            port,
        }
    }

    /// Get the data directory for storing models and binaries
    pub fn get_data_dir() -> Option<PathBuf> {
        ProjectDirs::from("com", "vaani", "vaani").map(|dirs| dirs.data_dir().to_path_buf())
    }

    /// Check if the sherpa-onnx server binary exists
    pub fn server_exists(&self) -> bool {
        if let Some(data_dir) = Self::get_data_dir() {
            let server_path = data_dir.join("sherpa-onnx-online-websocket-server.exe");
            server_path.exists()
        } else {
            false
        }
    }

    /// Check if the Whisper tiny.en model exists
    pub fn model_exists(&self) -> bool {
        if let Some(data_dir) = Self::get_data_dir() {
            let model_dir = data_dir.join("models").join("whisper-tiny.en");
            model_dir.exists()
        } else {
            false
        }
    }

    /// Start the sherpa-onnx server
    pub fn start(&self) -> Result<(), SherpaError> {
        let mut process_guard = self.process.lock().unwrap();
        if process_guard.is_some() {
            info!("Server already running");
            return Ok(());
        }

        let data_dir =
            Self::get_data_dir().ok_or_else(|| SherpaError::SpawnFailed("No data dir".into()))?;

        let server_path = data_dir.join("sherpa-onnx-online-websocket-server.exe");
        if !server_path.exists() {
            return Err(SherpaError::NotFound(server_path.display().to_string()));
        }

        let model_dir = data_dir.join("models").join("whisper-tiny.en");
        if !model_dir.exists() {
            return Err(SherpaError::NotFound(model_dir.display().to_string()));
        }

        // Build the command with model paths
        let encoder_path = model_dir.join("tiny.en-encoder.onnx");
        let decoder_path = model_dir.join("tiny.en-decoder.onnx");
        let tokens_path = model_dir.join("tiny.en-tokens.txt");

        info!("Starting sherpa-onnx server on port {}", self.port);

        let child = Command::new(&server_path)
            .args([
                "--port",
                &self.port.to_string(),
                "--whisper-encoder",
                encoder_path.to_str().unwrap_or(""),
                "--whisper-decoder",
                decoder_path.to_str().unwrap_or(""),
                "--tokens",
                tokens_path.to_str().unwrap_or(""),
                "--num-threads",
                "2",
            ])
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| SherpaError::SpawnFailed(e.to_string()))?;

        info!("Sherpa-onnx server started with PID {}", child.id());
        *process_guard = Some(child);

        // Give the server time to initialize
        std::thread::sleep(std::time::Duration::from_secs(2));

        Ok(())
    }

    /// Stop the sherpa-onnx server
    pub fn stop(&self) {
        let mut process_guard = self.process.lock().unwrap();
        if let Some(mut child) = process_guard.take() {
            info!("Stopping sherpa-onnx server");
            if let Err(e) = child.kill() {
                warn!("Failed to kill server process: {}", e);
            }
            let _ = child.wait();
        }
    }

    /// Check if the server is running
    pub fn is_running(&self) -> bool {
        let mut process_guard = self.process.lock().unwrap();
        if let Some(ref mut child) = *process_guard {
            match child.try_wait() {
                Ok(None) => true, // Still running
                Ok(Some(_)) => {
                    // Process exited
                    *process_guard = None;
                    false
                }
                Err(e) => {
                    error!("Failed to check server status: {}", e);
                    false
                }
            }
        } else {
            false
        }
    }

    /// Get the server address
    pub fn get_address(&self) -> String {
        format!("127.0.0.1:{}", self.port)
    }
}

impl Drop for SherpaManager {
    fn drop(&mut self) {
        self.stop();
    }
}

impl Default for SherpaManager {
    fn default() -> Self {
        Self::new(6006)
    }
}
