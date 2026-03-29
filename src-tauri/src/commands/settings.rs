use crate::state::{AppState, Settings};
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub fn get_settings(state: State<'_, Arc<AppState>>) -> Settings {
    state.settings.read().clone()
}

#[tauri::command]
pub fn update_settings(state: State<'_, Arc<AppState>>, settings: Settings) -> Result<(), String> {
    *state.settings.write() = settings;
    Ok(())
}

#[tauri::command]
pub fn set_auto_send(state: State<'_, Arc<AppState>>, enabled: bool) {
    state.settings.write().auto_send_on_stop = enabled;
}

#[tauri::command]
pub fn get_auto_send(state: State<'_, Arc<AppState>>) -> bool {
    state.settings.read().auto_send_on_stop
}
