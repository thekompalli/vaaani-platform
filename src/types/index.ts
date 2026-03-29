// Segment states
export type SegmentState = "idle" | "capturing" | "frozen" | "inferencing";

// ASR server mode
export type AsrMode = "auto" | "external";

// App mode - local (Ollama) or cloud (OpenRouter)
export type AppMode = "local" | "cloud" | null;

// Settings interfaces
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
  theme: "dark" | "light" | "glass" | "kindle";
}

// Event payloads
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

// Context document
export interface ContextDocument {
  name: string;
  content: string;
}

// App state
export interface AppState {
  // Connection status
  isAudioCapturing: boolean;
  isAsrConnected: boolean;

  // Transcripts
  liveTranscript: string;
  partialText: string;
  segmentText: string;
  segmentPartial: string;
  llmResponse: string;
  lastEventId: number;
  captureStartEventId: number;
  skipNextFinalization: boolean;

  // Segment state
  segmentState: SegmentState;

  // Settings
  settings: Settings;

  // Status
  statusMessage: string | null;
  statusType: StatusEvent["type"] | null;

  // Actions
  setLastEventId: (id: number) => void;
  setCaptureStartEventId: (id: number) => void;
  setSkipNextFinalization: (skip: boolean) => void;
  setLiveTranscript: (text: string) => void;
  setPartialText: (text: string) => void;
  appendToLiveTranscript: (text: string) => void;
  setSegmentText: (text: string) => void;
  setSegmentPartial: (text: string) => void;
  setLlmResponse: (response: string) => void;
  appendToLlmResponse: (token: string) => void;
  setSegmentState: (state: SegmentState) => void;
  setSettings: (settings: Settings) => void;
  setAppMode: (mode: AppMode) => void;
  setStatus: (message: string | null, type?: StatusEvent["type"]) => void;
  setConnectionStatus: (audio: boolean, asr: boolean) => void;
  reset: () => void;
}
