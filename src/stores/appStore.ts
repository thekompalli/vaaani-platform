import { create } from "zustand";
import type { AppState, Settings, SegmentState, StatusEvent, AppMode } from "../types";

const DEFAULT_SYSTEM_PROMPT = "You are a helpful assistant that role-plays as the user based on their uploaded document/resume. When a context document is provided:\n1. Answer AS IF you are the person described in the document\n2. Use first-person (I, my, me) when responding\n3. Draw from the document's information to answer questions\n4. Be natural and conversational\n5. Fix transcription errors silently\n\nWhen NO context document is provided, just respond helpfully to the transcript.\n\nIMPORTANT: Give direct answers only. No preamble, no \"I notice\", no explaining your reasoning.";

const defaultSettings: Settings = {
  app_mode: null, // null means not yet selected
  asr_server: {
    mode: "external",
    address: "127.0.0.1:6006",
  },
  ollama: {
    base_url: "http://localhost:11434",
    model: "llama3.2:3b",
    system_prompt: DEFAULT_SYSTEM_PROMPT,
  },
  openrouter: {
    api_key: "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",
    model: "google/gemini-3-flash-preview",
    system_prompt: DEFAULT_SYSTEM_PROMPT,
  },
  hotkey: "Ctrl+Alt+Space",
  auto_send_on_stop: true,
  theme: "dark",
};

export const useAppStore = create<AppState>((set) => ({
  // Connection status
  isAudioCapturing: false,
  isAsrConnected: false,

  // Transcripts
  liveTranscript: "",
  partialText: "",
  segmentText: "",
  segmentPartial: "", // Current partial text within segment capture
  llmResponse: "",
  lastEventId: 0,
  captureStartEventId: 0, // Event ID when capture started - ignore events before this
  skipNextFinalization: false, // Skip the next finalization event (it's from before capture started)

  // Setter for captureStartEventId
  setCaptureStartEventId: (id: number) => set({ captureStartEventId: id }),
  setSkipNextFinalization: (skip: boolean) => set({ skipNextFinalization: skip }),

  // Segment state
  segmentState: "idle",

  // Settings
  settings: defaultSettings,

  // Status
  statusMessage: null,
  statusType: null,

  // Actions
  setLastEventId: (id) => set({ lastEventId: id }),
  setLiveTranscript: (text: string) => set({ liveTranscript: text }),
  setPartialText: (text: string) => set({ partialText: text }),

  appendToLiveTranscript: (text: string) =>
    set((state) => ({
      liveTranscript: state.liveTranscript
        ? `${state.liveTranscript} ${text}`
        : text,
    })),

  setSegmentText: (text: string) => set({ segmentText: text }),

  setSegmentPartial: (text: string) => set({ segmentPartial: text }),

  setLlmResponse: (response: string) => set({ llmResponse: response }),

  appendToLlmResponse: (token: string) =>
    set((state) => ({
      llmResponse: state.llmResponse + token,
    })),

  setSegmentState: (state: SegmentState) => set({ segmentState: state }),

  setSettings: (settings: Settings) => set({ settings }),

  setAppMode: (mode: AppMode) =>
    set((state) => ({
      settings: { ...state.settings, app_mode: mode },
    })),

  setStatus: (message: string | null, type: StatusEvent["type"] = "info") =>
    set({ statusMessage: message, statusType: type }),

  setConnectionStatus: (audio: boolean, asr: boolean) =>
    set({ isAudioCapturing: audio, isAsrConnected: asr }),

  reset: () =>
    set({
      liveTranscript: "",
      segmentText: "",
      segmentPartial: "",
      llmResponse: "",
      segmentState: "idle",
      statusMessage: null,
      statusType: null,
    }),
}));
