import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AppMode, ContextDocument, SegmentState, Settings, StatusEvent } from "../types";
import { idbStorage } from "../lib/idbStorage";

const DEFAULT_SYSTEM_PROMPT =
  'You are a helpful assistant for meeting transcripts.\n- Fix transcription errors silently.\n- Be direct and concise.\n- When a context document is provided, use it as grounding.\n- If asked for actions, include owners and due dates when possible.\n\nNo preamble. No meta commentary.';

export type AiRunStatus = "streaming" | "done" | "error";

export interface AiRun {
  id: string;
  title: string;
  createdAt: number;
  source: "segment" | "transcript" | "custom";
  content: string;
  status: AiRunStatus;
  error?: string;
}

export interface Utterance {
  id: number;
  ts: number;
  speaker: number;
  text: string;
}

export type ContextKind = "pdf" | "text" | "email" | "crm" | "note";
export type ContextOrigin = "upload" | "paste" | "integration";

export interface ContextItem {
  id: string;
  title: string;
  kind: ContextKind;
  origin: ContextOrigin;
  createdAt: number;
  updatedAt: number;
  content: string;
  tags: string[];
  source?: {
    provider?: string;
    externalId?: string;
    url?: string;
  };
}

export interface ContextPack {
  id: string;
  title: string;
  contextIds: string[];
  createdAt: number;
}

export interface VaaniStore {
  // Connection
  isAudioCapturing: boolean;
  isAsrConnected: boolean;

  // Status toast
  statusMessage: string | null;
  statusType: StatusEvent["type"] | null;

  // Transcript
  liveTranscript: string;
  partialText: string;
  lastEventId: number;
  utterances: Utterance[];

  // Segment capture
  segmentState: SegmentState;
  segmentText: string;
  segmentPartial: string;
  captureStartEventId: number;
  skipNextFinalization: boolean;

  // AI responses
  aiRuns: AiRun[];
  activeAiRunId: string | null;

  // Settings & context
  settings: Settings;
  contextDoc: ContextDocument | null;

  // Context vault + selection
  contexts: ContextItem[];
  activeContextIds: string[];
  contextPacks: ContextPack[];

  // Actions
  setConnectionStatus: (audio: boolean, asr: boolean) => void;
  setStatus: (message: string | null, type?: StatusEvent["type"]) => void;

  setLiveTranscript: (text: string) => void;
  appendToLiveTranscript: (text: string) => void;
  setPartialText: (text: string) => void;
  setLastEventId: (id: number) => void;
  addUtterance: (u: Utterance) => void;
  clearUtterances: () => void;

  setSegmentState: (state: SegmentState) => void;
  setSegmentText: (text: string) => void;
  setSegmentPartial: (text: string) => void;
  setCaptureStartEventId: (id: number) => void;
  setSkipNextFinalization: (skip: boolean) => void;

  startAiRun: (title: string, source: AiRun["source"]) => string;
  appendAiToken: (token: string) => void;
  finishAiRun: () => void;
  failAiRun: (error: string) => void;
  clearAiRuns: () => void;

  setSettings: (settings: Settings) => void;
  patchSettings: (partial: Partial<Settings>) => void;
  setAppMode: (mode: AppMode) => void;

  setContextDoc: (doc: ContextDocument | null) => void;

  addContext: (item: ContextItem) => void;
  updateContext: (id: string, patch: Partial<Pick<ContextItem, "title" | "tags" | "content" | "updatedAt">>) => void;
  removeContext: (id: string) => void;

  setActiveContextIds: (ids: string[]) => void;
  toggleContextActive: (id: string) => void;
  clearActiveContexts: () => void;

  createContextPack: (title: string) => void;
  deleteContextPack: (id: string) => void;
  applyContextPack: (id: string) => void;

  resetBuffers: () => void;
}

function createId(prefix: string) {
  const rand = Math.random().toString(16).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

const defaultSettings: Settings = {
  app_mode: null,
  asr_server: { mode: "external", address: "127.0.0.1:6006" },
  ollama: { base_url: "http://localhost:11434", model: "llama3.2:3b", system_prompt: DEFAULT_SYSTEM_PROMPT },
  openrouter: { api_key: "", model: "google/gemini-3-flash-preview", system_prompt: DEFAULT_SYSTEM_PROMPT },
  hotkey: "Ctrl+Alt+Space",
  auto_send_on_stop: true,
};

export const useVaaniStore = create<VaaniStore>()(
  persist(
    (set, get) => ({
      // Connection
      isAudioCapturing: false,
      isAsrConnected: false,

      // Status
      statusMessage: null,
      statusType: null,

      // Transcript
      liveTranscript: "",
      partialText: "",
      lastEventId: 0,
      utterances: [],

      // Segment
      segmentState: "idle",
      segmentText: "",
      segmentPartial: "",
      captureStartEventId: 0,
      skipNextFinalization: false,

      // AI
      aiRuns: [],
      activeAiRunId: null,

      // Settings
      settings: defaultSettings,
      contextDoc: null,

      // Context vault
      contexts: [],
      activeContextIds: [],
      contextPacks: [],

      setConnectionStatus: (audio, asr) => set({ isAudioCapturing: audio, isAsrConnected: asr }),

      setStatus: (message, type = "info") => set({ statusMessage: message, statusType: type }),

      setLiveTranscript: (text) => set({ liveTranscript: text }),
      appendToLiveTranscript: (text) =>
        set((state) => ({
          liveTranscript: state.liveTranscript ? `${state.liveTranscript} ${text}` : text,
        })),
      setPartialText: (text) => set({ partialText: text }),
      setLastEventId: (id) => set({ lastEventId: id }),
      addUtterance: (u) =>
        set((state) => ({
          utterances: [...state.utterances.slice(-199), u],
        })),
      clearUtterances: () => set({ utterances: [] }),

      setSegmentState: (state) => set({ segmentState: state }),
      setSegmentText: (text) => set({ segmentText: text }),
      setSegmentPartial: (text) => set({ segmentPartial: text }),
      setCaptureStartEventId: (id) => set({ captureStartEventId: id }),
      setSkipNextFinalization: (skip) => set({ skipNextFinalization: skip }),

      startAiRun: (title, source) => {
        const id = createId("run");
        const run: AiRun = {
          id,
          title,
          createdAt: Date.now(),
          source,
          content: "",
          status: "streaming",
        };
        set((state) => ({
          aiRuns: [run, ...state.aiRuns].slice(0, 30),
          activeAiRunId: id,
        }));
        return id;
      },
      appendAiToken: (token) => {
        const activeId = get().activeAiRunId;
        if (!activeId) return;
        set((state) => ({
          aiRuns: state.aiRuns.map((r) =>
            r.id === activeId && r.status === "streaming" ? { ...r, content: r.content + token } : r
          ),
        }));
      },
      finishAiRun: () => {
        const activeId = get().activeAiRunId;
        if (!activeId) return;
        set((state) => ({
          aiRuns: state.aiRuns.map((r) => (r.id === activeId ? { ...r, status: "done" } : r)),
        }));
      },
      failAiRun: (error) => {
        const activeId = get().activeAiRunId;
        if (!activeId) return;
        set((state) => ({
          aiRuns: state.aiRuns.map((r) =>
            r.id === activeId ? { ...r, status: "error", error } : r
          ),
        }));
      },
      clearAiRuns: () => set({ aiRuns: [], activeAiRunId: null }),

      setSettings: (settings) => set({ settings }),
      patchSettings: (partial) =>
        set((state) => ({
          settings: { ...state.settings, ...partial },
        })),
      setAppMode: (mode) =>
        set((state) => ({
          settings: { ...state.settings, app_mode: mode },
        })),

      setContextDoc: (doc) => set({ contextDoc: doc }),

      addContext: (item) =>
        set((state) => ({
          contexts: [item, ...state.contexts].slice(0, 200),
        })),

      updateContext: (id, patch) =>
        set((state) => ({
          contexts: state.contexts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),

      removeContext: (id) =>
        set((state) => ({
          contexts: state.contexts.filter((c) => c.id !== id),
          activeContextIds: state.activeContextIds.filter((cid) => cid !== id),
          contextPacks: state.contextPacks.map((p) => ({
            ...p,
            contextIds: p.contextIds.filter((cid) => cid !== id),
          })),
        })),

      setActiveContextIds: (ids) => set({ activeContextIds: [...new Set(ids)] }),
      toggleContextActive: (id) => {
        const current = get().activeContextIds;
        if (current.includes(id)) set({ activeContextIds: current.filter((x) => x !== id) });
        else set({ activeContextIds: [...current, id] });
      },
      clearActiveContexts: () => set({ activeContextIds: [] }),

      createContextPack: (title) => {
        const ids = get().activeContextIds;
        const t = title.trim();
        if (!t) return;
        const pack: ContextPack = { id: createId("pack"), title: t, contextIds: [...new Set(ids)], createdAt: Date.now() };
        set((state) => ({ contextPacks: [pack, ...state.contextPacks].slice(0, 50) }));
      },
      deleteContextPack: (id) => set((state) => ({ contextPacks: state.contextPacks.filter((p) => p.id !== id) })),
      applyContextPack: (id) => {
        const pack = get().contextPacks.find((p) => p.id === id);
        if (!pack) return;
        set({ activeContextIds: [...new Set(pack.contextIds)] });
      },

      resetBuffers: () =>
        set({
          liveTranscript: "",
          partialText: "",
          utterances: [],
          segmentText: "",
          segmentPartial: "",
          segmentState: "idle",
          lastEventId: 0,
          captureStartEventId: 0,
          skipNextFinalization: false,
          statusMessage: null,
          statusType: null,
        }),
    }),
    {
      name: "vaani-frontendv2",
      version: 1,
      storage: createJSONStorage(() => idbStorage),
      partialize: (state) => ({
        settings: {
          app_mode: state.settings.app_mode,
          openrouter: state.settings.openrouter,
          ollama: state.settings.ollama,
          asr_server: state.settings.asr_server,
          hotkey: state.settings.hotkey,
          auto_send_on_stop: state.settings.auto_send_on_stop,
        },
        contexts: state.contexts,
        activeContextIds: state.activeContextIds,
        contextPacks: state.contextPacks,
      }),
      merge: (persisted: unknown, current) => {
        const p = persisted as Partial<VaaniStore> | undefined;
        return {
          ...current,
          settings: p?.settings ? { ...current.settings, ...p.settings } : current.settings,
          contexts: p?.contexts ?? current.contexts,
          activeContextIds: p?.activeContextIds ?? current.activeContextIds,
          contextPacks: p?.contextPacks ?? current.contextPacks,
        };
      },
    }
  )
);
