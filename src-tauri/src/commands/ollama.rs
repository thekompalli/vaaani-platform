use crate::services::OllamaClient;
use crate::state::{AppState, SegmentState};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Runtime, State};
use tracing::error;

#[tauri::command]
pub async fn send_to_llm<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, Arc<AppState>>,
    prompt: Option<String>,
) -> Result<(), String> {
    let current_state = state.segment_state.read().clone();
    if current_state != SegmentState::Frozen {
        return Err("Can only send to LLM when segment is frozen".to_string());
    }

    // Get the segment text to send
    let segment_text = state.segment_text.read().clone();
    if segment_text.is_empty() {
        return Err("No segment text to send".to_string());
    }

    // Get settings
    let settings = state.settings.read().clone();

    // Get context document if available
    let context_doc = state.context_document.read().clone();

    // Build the user prompt with optional context
    let user_prompt = match prompt {
        Some(p) => p.replace("{segment}", &segment_text),
        None => {
            if let Some(doc) = &context_doc {
                // With context document - instruct to answer AS IF they are the person in the document
                format!(
                    r#"You are role-playing as the person described in the following document. Answer questions as if YOU are this person, using first-person ("I", "my", "me"). Use the information from the document to respond.

=== YOUR BACKGROUND/RESUME ===
{}
=== END BACKGROUND ===

The interviewer/person just said:
"{}"

Respond as yourself (the person in the document above), in first person. Be natural and conversational."#,
                    doc.content, segment_text
                )
            } else {
                // Without context - just respond to transcript
                format!("[Transcript]\n{}\n[/Transcript]\n\nRespond directly.", segment_text)
            }
        }
    };

    // Update state to inferencing
    *state.segment_state.write() = SegmentState::Inferencing;
    *state.llm_response.write() = String::new();

    // Create Ollama client and start streaming
    let ollama = OllamaClient::new();
    let state_clone = state.inner().clone();

    tokio::spawn(async move {
        match ollama
            .generate(
                &settings.ollama.base_url,
                &settings.ollama.model,
                &settings.ollama.system_prompt,
                &user_prompt,
            )
            .await
        {
            Ok(mut rx) => {
                while let Some(event) = rx.recv().await {
                    // Append to response
                    state_clone.llm_response.write().push_str(&event.token);

                    // Emit to frontend
                    if let Err(e) = app.emit("llm_token", &event) {
                        error!("Failed to emit LLM token: {}", e);
                    }

                    if event.done {
                        // Complete inference
                        *state_clone.segment_state.write() = SegmentState::Idle;
                        if let Err(e) = app.emit(
                            "llm_complete",
                            serde_json::json!({
                                "response": *state_clone.llm_response.read()
                            }),
                        ) {
                            error!("Failed to emit LLM complete: {}", e);
                        }
                        break;
                    }
                }
            }
            Err(e) => {
                error!("Ollama error: {}", e);
                *state_clone.segment_state.write() = SegmentState::Frozen;
                let _ = app.emit(
                    "llm_error",
                    serde_json::json!({
                        "error": e.to_string()
                    }),
                );
            }
        }
    });

    Ok(())
}

#[tauri::command]
pub fn get_llm_response(state: State<'_, Arc<AppState>>) -> String {
    state.llm_response.read().clone()
}
