use crate::state::AppState;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub fn is_asr_connected(state: State<'_, Arc<AppState>>) -> bool {
    *state.is_asr_connected.read()
}

#[tauri::command]
pub fn get_live_transcript(state: State<'_, Arc<AppState>>) -> String {
    state.live_transcript.read().clone()
}

#[tauri::command]
pub fn clear_live_transcript(state: State<'_, Arc<AppState>>) {
    *state.live_transcript.write() = String::new();
}
