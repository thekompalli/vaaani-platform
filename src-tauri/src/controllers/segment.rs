//! Segment controller - state machine for managing transcript segments

use crate::state::{AppState, SegmentState};
use serde::Serialize;
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Runtime};
use tracing::info;

#[derive(Debug, Clone, Serialize)]
pub struct SegmentStateEvent {
    pub state: SegmentState,
    pub segment_text: String,
}

pub struct SegmentController<R: Runtime> {
    state: Arc<AppState>,
    app_handle: AppHandle<R>,
}

impl<R: Runtime> SegmentController<R> {
    pub fn new(state: Arc<AppState>, app_handle: AppHandle<R>) -> Self {
        Self { state, app_handle }
    }

    /// Toggle segment capture (single hotkey operation)
    /// Idle -> Capturing -> Frozen
    pub fn toggle(&self) {
        let current_state = self.state.segment_state.read().clone();
        let new_state = match current_state {
            SegmentState::Idle => {
                // Start capturing - clear the segment buffer
                *self.state.segment_text.write() = String::new();
                *self.state.llm_response.write() = String::new();
                info!("Segment capture started");
                SegmentState::Capturing
            }
            SegmentState::Capturing => {
                // Stop capturing - freeze the segment
                info!("Segment capture stopped, text frozen");
                SegmentState::Frozen
            }
            SegmentState::Frozen => {
                // Already frozen, do nothing on hotkey
                // User must explicitly send to LLM or discard
                info!("Segment already frozen");
                SegmentState::Frozen
            }
            SegmentState::Inferencing => {
                // Currently processing with LLM, ignore
                info!("Currently inferencing, ignoring toggle");
                SegmentState::Inferencing
            }
        };

        if new_state != current_state {
            *self.state.segment_state.write() = new_state.clone();
            self.emit_state_change(new_state);
        }
    }

    /// Append text to the segment (only when capturing)
    pub fn append_text(&self, text: &str) {
        let current_state = self.state.segment_state.read().clone();
        if current_state == SegmentState::Capturing {
            let mut segment = self.state.segment_text.write();
            if !segment.is_empty() && !text.starts_with(' ') {
                segment.push(' ');
            }
            segment.push_str(text);
        }
    }

    /// Start LLM inference
    pub fn start_inference(&self) {
        let current_state = self.state.segment_state.read().clone();
        if current_state == SegmentState::Frozen {
            *self.state.llm_response.write() = String::new();
            *self.state.segment_state.write() = SegmentState::Inferencing;
            self.emit_state_change(SegmentState::Inferencing);
            info!("Starting LLM inference");
        }
    }

    /// Complete LLM inference
    pub fn complete_inference(&self) {
        let current_state = self.state.segment_state.read().clone();
        if current_state == SegmentState::Inferencing {
            *self.state.segment_state.write() = SegmentState::Idle;
            self.emit_state_change(SegmentState::Idle);
            info!("LLM inference complete, returning to idle");
        }
    }

    /// Discard the current segment
    pub fn discard(&self) {
        *self.state.segment_text.write() = String::new();
        *self.state.llm_response.write() = String::new();
        *self.state.segment_state.write() = SegmentState::Idle;
        self.emit_state_change(SegmentState::Idle);
        info!("Segment discarded");
    }

    /// Get current segment text
    pub fn get_segment_text(&self) -> String {
        self.state.segment_text.read().clone()
    }

    /// Get current state
    pub fn get_state(&self) -> SegmentState {
        self.state.segment_state.read().clone()
    }

    /// Check if auto-send is enabled
    pub fn is_auto_send_enabled(&self) -> bool {
        self.state.settings.read().auto_send_on_stop
    }

    fn emit_state_change(&self, state: SegmentState) {
        let event = SegmentStateEvent {
            state,
            segment_text: self.state.segment_text.read().clone(),
        };

        if let Err(e) = self.app_handle.emit("segment_state_changed", event) {
            tracing::error!("Failed to emit segment state change: {}", e);
        }
    }
}
