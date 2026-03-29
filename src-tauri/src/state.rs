use parking_lot::RwLock;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use tokio::sync::mpsc;

/// Application settings
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    pub asr_server: AsrServerSettings,
    pub ollama: OllamaSettings,
    pub hotkey: String,
    pub auto_send_on_stop: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AsrServerSettings {
    pub mode: AsrMode,
    pub address: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum AsrMode {
    Auto,
    External,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OllamaSettings {
    pub base_url: String,
    pub model: String,
    pub system_prompt: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            asr_server: AsrServerSettings {
                mode: AsrMode::External,
                address: "127.0.0.1:6006".to_string(),
            },
            ollama: OllamaSettings {
                base_url: "http://localhost:11434".to_string(),
                model: "llama3.2:3b".to_string(),
                system_prompt: "You are a helpful assistant that role-plays as the user based on their uploaded document/resume. When a context document is provided:\n1. Answer AS IF you are the person described in the document\n2. Use first-person (I, my, me) when responding\n3. Draw from the document's information to answer questions\n4. Be natural and conversational\n5. Fix transcription errors silently\n\nWhen NO context document is provided, just respond helpfully to the transcript.\n\nIMPORTANT: Give direct answers only. No preamble, no \"I notice\", no explaining your reasoning.".to_string(),
            },
            hotkey: "Ctrl+Alt+Space".to_string(),
            auto_send_on_stop: false,
        }
    }
}

/// Segment state machine states
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum SegmentState {
    Idle,
    Capturing,
    Frozen,
    Inferencing,
}

/// Audio frame data to send to ASR
pub struct AudioFrame {
    pub samples: Vec<i16>,
}

/// Transcript event from ASR
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TranscriptEvent {
    pub id: u64,
    pub text: String,
    pub is_final: bool,
}

/// LLM token event
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LlmTokenEvent {
    pub token: String,
    pub done: bool,
}

/// Context document for RAG
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ContextDocument {
    pub name: String,
    pub content: String,
}

/// Shared application state
pub struct AppState {
    pub settings: RwLock<Settings>,
    pub segment_state: RwLock<SegmentState>,
    pub live_transcript: RwLock<String>,
    pub segment_text: RwLock<String>,
    pub llm_response: RwLock<String>,
    pub context_document: RwLock<Option<ContextDocument>>,
    pub is_capturing_audio: RwLock<bool>,
    pub is_asr_connected: RwLock<bool>,
    pub audio_tx: RwLock<Option<mpsc::Sender<AudioFrame>>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            settings: RwLock::new(Settings::default()),
            segment_state: RwLock::new(SegmentState::Idle),
            live_transcript: RwLock::new(String::new()),
            segment_text: RwLock::new(String::new()),
            llm_response: RwLock::new(String::new()),
            context_document: RwLock::new(None),
            is_capturing_audio: RwLock::new(false),
            is_asr_connected: RwLock::new(false),
            audio_tx: RwLock::new(None),
        }
    }
}

impl AppState {
    pub fn new() -> Arc<Self> {
        Arc::new(Self::default())
    }
}
