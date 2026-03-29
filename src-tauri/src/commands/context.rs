use crate::state::{AppState, ContextDocument};
use base64::Engine;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub fn set_context_document(
    state: State<'_, Arc<AppState>>,
    name: String,
    content: String,
) -> Result<(), String> {
    if content.is_empty() {
        return Err("Document content is empty".to_string());
    }

    let doc = ContextDocument { name, content };
    *state.context_document.write() = Some(doc);
    Ok(())
}

/// Set context document from PDF file (base64 encoded)
#[tauri::command]
pub fn set_context_from_pdf(
    state: State<'_, Arc<AppState>>,
    name: String,
    base64_data: String,
) -> Result<(), String> {
    // Decode base64
    let pdf_bytes = base64::engine::general_purpose::STANDARD
        .decode(&base64_data)
        .map_err(|e| format!("Failed to decode PDF data: {}", e))?;

    // Extract text from PDF
    let content = pdf_extract::extract_text_from_mem(&pdf_bytes)
        .map_err(|e| format!("Failed to extract text from PDF: {}", e))?;

    if content.trim().is_empty() {
        return Err("No text content found in PDF".to_string());
    }

    let doc = ContextDocument { name, content };
    *state.context_document.write() = Some(doc);
    Ok(())
}

#[tauri::command]
pub fn get_context_document(state: State<'_, Arc<AppState>>) -> Option<ContextDocument> {
    state.context_document.read().clone()
}

#[tauri::command]
pub fn clear_context_document(state: State<'_, Arc<AppState>>) {
    *state.context_document.write() = None;
}
