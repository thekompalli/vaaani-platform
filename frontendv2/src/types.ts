export type SegmentState = "idle" | "capturing" | "frozen" | "inferencing";

export type AsrMode = "auto" | "external";
export type AppMode = "local" | "cloud" | null;

export interface AsrServerSettings {
  mode: AsrMode;
  address: string;
}

export interface OllamaSettings {
  base_url: string;
  model: string;
  system_prompt: string;
}

export interface OpenRouterSettings {
  api_key: string;
  model: string;
  system_prompt: string;
}

export interface Settings {
  app_mode: AppMode;
  asr_server: AsrServerSettings;
  ollama: OllamaSettings;
  openrouter: OpenRouterSettings;
  hotkey: string;
  auto_send_on_stop: boolean;
}

export interface TranscriptEvent {
  id: number;
  text: string;
  is_final: boolean;
}

export interface SegmentStateInfo {
  state: SegmentState;
  segment_text: string;
  llm_response: string;
}

export interface LlmTokenEvent {
  token: string;
  done: boolean;
}

export interface StatusEvent {
  message: string;
  type: "info" | "success" | "error" | "warning";
}

export interface ConnectionStatus {
  audio: boolean;
  asr: boolean;
}

export interface ContextDocument {
  name: string;
  content: string;
}

