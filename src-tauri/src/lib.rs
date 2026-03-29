pub mod commands;
pub mod controllers;
pub mod services;
pub mod state;

use services::{AsrClient, AudioCaptureService};
use state::{AppState, SegmentState};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager, Runtime};
use tracing::{error, info};

/// Initialize and run the audio capture and ASR pipeline
pub fn start_audio_pipeline<R: Runtime>(app_handle: AppHandle<R>, state: Arc<AppState>) {
    let settings = state.settings.read().clone();

    tokio::spawn(async move {
        // Create services
        let audio_service = AudioCaptureService::new();
        let asr_client = AsrClient::new();

        // Start audio capture
        let audio_rx = match audio_service.start() {
            Ok(rx) => {
                *state.is_capturing_audio.write() = true;
                info!("Audio capture started");
                let _ = app_handle.emit(
                    "connection_status",
                    serde_json::json!({
                        "audio": true,
                        "asr": false
                    }),
                );
                rx
            }
            Err(e) => {
                error!("Failed to start audio capture: {}", e);
                let _ = app_handle.emit(
                    "status_update",
                    serde_json::json!({
                        "message": format!("Audio capture error: {}", e),
                        "type": "error"
                    }),
                );
                return;
            }
        };

        // Connect to ASR server
        let mut transcript_rx = match asr_client.connect(&settings.asr_server.address, audio_rx).await
        {
            Ok(rx) => {
                *state.is_asr_connected.write() = true;
                info!("Connected to ASR server");
                let _ = app_handle.emit(
                    "connection_status",
                    serde_json::json!({
                        "audio": true,
                        "asr": true
                    }),
                );
                let _ = app_handle.emit(
                    "status_update",
                    serde_json::json!({
                        "message": "Connected to ASR server",
                        "type": "success"
                    }),
                );
                rx
            }
            Err(e) => {
                error!("Failed to connect to ASR: {}", e);
                let _ = app_handle.emit(
                    "status_update",
                    serde_json::json!({
                        "message": format!("ASR connection error: {}", e),
                        "type": "error"
                    }),
                );
                return;
            }
        };

        // Process transcript events
        while let Some(event) = transcript_rx.recv().await {
            // Update live transcript
            {
                let mut transcript = state.live_transcript.write();
                if event.is_final {
                    if !transcript.is_empty() {
                        transcript.push(' ');
                    }
                    transcript.push_str(&event.text);
                }
            }

            // If capturing, append to segment
            {
                let segment_state = state.segment_state.read().clone();
                if segment_state == SegmentState::Capturing {
                    let mut segment = state.segment_text.write();
                    if event.is_final && !event.text.is_empty() {
                        if !segment.is_empty() {
                            segment.push(' ');
                        }
                        segment.push_str(&event.text);
                    }
                }
            }

            // Emit transcript update to frontend
            if let Err(e) = app_handle.emit("transcript_update", &event) {
                error!("Failed to emit transcript: {}", e);
            }
        }

        *state.is_asr_connected.write() = false;
        *state.is_capturing_audio.write() = false;
        info!("Audio pipeline stopped");
    });
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tracing_subscriber::fmt::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            let state = AppState::new();
            app.manage(state.clone());

            // Start audio pipeline after a short delay
            let app_handle = app.handle().clone();
            let state_clone = state.clone();
            std::thread::spawn(move || {
                std::thread::sleep(std::time::Duration::from_secs(2));
                let rt = tokio::runtime::Runtime::new().unwrap();
                rt.block_on(async {
                    start_audio_pipeline(app_handle, state_clone);
                    // Keep the runtime alive
                    loop {
                        tokio::time::sleep(tokio::time::Duration::from_secs(60)).await;
                    }
                });
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::start_audio_capture,
            commands::stop_audio_capture,
            commands::is_audio_capturing,
            commands::is_asr_connected,
            commands::get_live_transcript,
            commands::clear_live_transcript,
            commands::send_to_llm,
            commands::get_llm_response,
            commands::toggle_segment,
            commands::discard_segment,
            commands::get_segment_state,
            commands::get_segment_text,
            commands::set_segment_text,
            commands::get_settings,
            commands::update_settings,
            commands::set_auto_send,
            commands::get_auto_send,
            commands::set_context_document,
            commands::set_context_from_pdf,
            commands::get_context_document,
            commands::clear_context_document,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
