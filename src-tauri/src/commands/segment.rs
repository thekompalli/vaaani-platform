use crate::state::{AppState, SegmentState};
use serde::Serialize;
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Runtime, State};

#[derive(Debug, Clone, Serialize)]
pub struct SegmentStateInfo {
    pub state: SegmentState,
    pub segment_text: String,
    pub llm_response: String,
}

#[tauri::command]
pub fn toggle_segment<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, Arc<AppState>>,
) -> SegmentStateInfo {
    let current_state = state.segment_state.read().clone();

    let new_state = match current_state {
        SegmentState::Idle => {
            // Start capturing
            *state.segment_text.write() = String::new();
            *state.llm_response.write() = String::new();
            SegmentState::Capturing
        }
        SegmentState::Capturing => {
            // Stop capturing, freeze
            SegmentState::Frozen
        }
        SegmentState::Frozen | SegmentState::Inferencing => {
            // Ignore toggle when frozen or inferencing
            current_state.clone()
        }
    };

    if new_state != current_state {
        *state.segment_state.write() = new_state.clone();
    }

    let info = SegmentStateInfo {
        state: new_state,
        segment_text: state.segment_text.read().clone(),
        llm_response: state.llm_response.read().clone(),
    };

    // Emit the state change
    let _ = app.emit("segment_state_changed", &info);

    info
}

#[tauri::command]
pub fn discard_segment<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, Arc<AppState>>,
) -> SegmentStateInfo {
    *state.segment_text.write() = String::new();
    *state.llm_response.write() = String::new();
    *state.segment_state.write() = SegmentState::Idle;

    let info = SegmentStateInfo {
        state: SegmentState::Idle,
        segment_text: String::new(),
        llm_response: String::new(),
    };

    let _ = app.emit("segment_state_changed", &info);

    info
}

#[tauri::command]
pub fn get_segment_state(state: State<'_, Arc<AppState>>) -> SegmentStateInfo {
    SegmentStateInfo {
        state: state.segment_state.read().clone(),
        segment_text: state.segment_text.read().clone(),
        llm_response: state.llm_response.read().clone(),
    }
}

#[tauri::command]
pub fn get_segment_text(state: State<'_, Arc<AppState>>) -> String {
    state.segment_text.read().clone()
}

#[tauri::command]
pub fn set_segment_text(state: State<'_, Arc<AppState>>, text: String) {
    *state.segment_text.write() = text;
}
