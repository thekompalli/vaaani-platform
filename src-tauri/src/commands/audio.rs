use crate::state::AppState;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub fn start_audio_capture(state: State<'_, Arc<AppState>>) -> Result<(), String> {
    let is_capturing = *state.is_capturing_audio.read();
    if is_capturing {
        return Err("Already capturing audio".to_string());
    }

    // Audio capture is started via the pipeline in main.rs
    // This command just updates the state
    *state.is_capturing_audio.write() = true;
    Ok(())
}

#[tauri::command]
pub fn stop_audio_capture(state: State<'_, Arc<AppState>>) -> Result<(), String> {
    *state.is_capturing_audio.write() = false;
    Ok(())
}

#[tauri::command]
pub fn is_audio_capturing(state: State<'_, Arc<AppState>>) -> bool {
    *state.is_capturing_audio.read()
}
