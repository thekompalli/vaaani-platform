//! Ollama REST API client with streaming support

use crate::state::LlmTokenEvent;
use futures_util::StreamExt;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use thiserror::Error;
use tokio::sync::mpsc;
use tracing::{error, info};

#[derive(Error, Debug)]
pub enum OllamaError {
    #[error("HTTP error: {0}")]
    Http(String),
    #[error("Parse error: {0}")]
    Parse(String),
    #[error("Connection refused - is Ollama running?")]
    ConnectionRefused,
}

#[derive(Serialize)]
struct ChatMessage {
    role: String,
    content: String,
}

#[derive(Serialize)]
struct ChatRequest {
    model: String,
    messages: Vec<ChatMessage>,
    stream: bool,
    /// Disable thinking/reasoning output for models that support it (qwen3, deepseek-r1, etc.)
    think: bool,
}

#[derive(Deserialize)]
struct ChatMessageResponse {
    content: String,
}

#[derive(Deserialize)]
struct ChatResponse {
    message: Option<ChatMessageResponse>,
    done: bool,
}

pub struct OllamaClient {
    client: Client,
    stop_signal: Arc<AtomicBool>,
}

impl OllamaClient {
    pub fn new() -> Self {
        Self {
            client: Client::new(),
            stop_signal: Arc::new(AtomicBool::new(false)),
        }
    }

    /// Send a prompt to Ollama and stream the response
    pub async fn generate(
        &self,
        base_url: &str,
        model: &str,
        system_prompt: &str,
        user_prompt: &str,
    ) -> Result<mpsc::Receiver<LlmTokenEvent>, OllamaError> {
        self.stop_signal.store(false, Ordering::SeqCst);

        let url = format!("{}/api/chat", base_url.trim_end_matches('/'));
        info!("Sending prompt to Ollama: {}", url);

        // Build messages with system prompt and user message
        // Add /no_think to disable reasoning for models that support it (qwen3, etc.)
        let mut messages = Vec::new();

        if !system_prompt.is_empty() {
            messages.push(ChatMessage {
                role: "system".to_string(),
                content: system_prompt.to_string(),
            });
        }

        messages.push(ChatMessage {
            role: "user".to_string(),
            content: user_prompt.to_string(),
        });

        let request = ChatRequest {
            model: model.to_string(),
            messages,
            stream: true,
            think: false, // Disable thinking/reasoning output
        };

        let response = self
            .client
            .post(&url)
            .json(&request)
            .send()
            .await
            .map_err(|e| {
                if e.is_connect() {
                    OllamaError::ConnectionRefused
                } else {
                    OllamaError::Http(e.to_string())
                }
            })?;

        if !response.status().is_success() {
            return Err(OllamaError::Http(format!(
                "HTTP {}: {}",
                response.status(),
                response.text().await.unwrap_or_default()
            )));
        }

        let (tx, rx) = mpsc::channel::<LlmTokenEvent>(128);
        let stop_signal = self.stop_signal.clone();

        // Stream the response
        tokio::spawn(async move {
            let mut stream = response.bytes_stream();

            while !stop_signal.load(Ordering::SeqCst) {
                match stream.next().await {
                    Some(Ok(bytes)) => {
                        // Parse NDJSON - each line is a JSON object
                        let text = String::from_utf8_lossy(&bytes);
                        for line in text.lines() {
                            if line.trim().is_empty() {
                                continue;
                            }

                            match serde_json::from_str::<ChatResponse>(line) {
                                Ok(resp) => {
                                    let token = resp
                                        .message
                                        .map(|m| m.content)
                                        .unwrap_or_default();
                                    let event = LlmTokenEvent {
                                        token,
                                        done: resp.done,
                                    };

                                    if tx.send(event).await.is_err() {
                                        info!("LLM token receiver dropped");
                                        return;
                                    }

                                    if resp.done {
                                        info!("LLM generation complete");
                                        return;
                                    }
                                }
                                Err(e) => {
                                    error!("Failed to parse Ollama response: {} - {}", e, line);
                                }
                            }
                        }
                    }
                    Some(Err(e)) => {
                        error!("Error reading Ollama stream: {}", e);
                        break;
                    }
                    None => {
                        info!("Ollama stream ended");
                        break;
                    }
                }
            }

            // Send final done event
            let _ = tx
                .send(LlmTokenEvent {
                    token: String::new(),
                    done: true,
                })
                .await;
        });

        Ok(rx)
    }

    pub fn stop(&self) {
        self.stop_signal.store(true, Ordering::SeqCst);
    }
}

impl Default for OllamaClient {
    fn default() -> Self {
        Self::new()
    }
}
