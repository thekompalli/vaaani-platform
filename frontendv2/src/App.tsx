import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import AiResponsesPanel from "./components/panels/AiResponsesPanel";
import LivePanel from "./components/panels/LivePanel";
import StudioPanel from "./components/panels/StudioPanel";
import ModeModal from "./components/ModeModal";
import StatusToast from "./components/StatusToast";
import TopBar from "./components/TopBar";
import type {
  ConnectionStatus,
  ContextDocument,
  LlmTokenEvent,
  SegmentStateInfo,
  Settings,
  StatusEvent,
  TranscriptEvent,
} from "./types";
import { useVaaniStore } from "./store/vaaniStore";

export default function App() {
  const [notebookTitle, setNotebookTitle] = useState("Untitled notebook");
  const appMode = useVaaniStore((s) => s.settings.app_mode);

  const title = useMemo(() => notebookTitle.trim() || "Untitled notebook", [notebookTitle]);

  useEffect(() => {
    const store = useVaaniStore.getState();

    const loadBackend = async () => {
      try {
        const backendSettings = await invoke<Partial<Settings>>("get_settings");
        store.patchSettings(backendSettings);
      } catch (error) {
        console.error("Failed to load backend settings:", error);
      }

      try {
        const doc = await invoke<ContextDocument | null>("get_context_document");
        store.setContextDoc(doc);
      } catch (error) {
        console.error("Failed to load context document:", error);
      }
    };

    loadBackend();

    const unsubscribes: Promise<() => void>[] = [];

    unsubscribes.push(
      listen<TranscriptEvent>("transcript_update", (event) => {
        const { id, text, is_final } = event.payload;
        const state = useVaaniStore.getState();

        if (id <= state.lastEventId) return;
        state.setLastEventId(id);

        const trimmed = text.trim();
        if (!trimmed) return;

        if (is_final) {
          state.appendToLiveTranscript(trimmed);
          state.setPartialText("");

          const speaker = state.utterances.length % 2;
          state.addUtterance({ id, ts: Date.now(), speaker, text: trimmed });

          if (state.segmentState === "capturing") {
            if (state.skipNextFinalization) {
              state.setSkipNextFinalization(false);
              state.setSegmentPartial("");
            } else {
              const next = state.segmentText ? `${state.segmentText} ${trimmed}` : trimmed;
              state.setSegmentText(next);
              state.setSegmentPartial("");
            }
          }
        } else {
          state.setPartialText(trimmed);
          if (state.segmentState === "capturing" && !state.skipNextFinalization) {
            state.setSegmentPartial(trimmed);
          }
        }
      })
    );

    unsubscribes.push(
      listen<SegmentStateInfo>("segment_state_changed", (event) => {
        const { state, segment_text } = event.payload;
        const s = useVaaniStore.getState();
        s.setSegmentState(state);
        s.setSegmentText(segment_text);
        if (state !== "capturing") s.setSegmentPartial("");
      })
    );

    unsubscribes.push(
      listen<LlmTokenEvent>("llm_token", (event) => {
        const { token, done } = event.payload;
        const s = useVaaniStore.getState();
        if (token && !done) s.appendAiToken(token);
        if (done) s.finishAiRun();
      })
    );

    unsubscribes.push(
      listen<{ response: string }>("llm_complete", () => {
        const s = useVaaniStore.getState();
        s.finishAiRun();
        s.setSegmentState("idle");
      })
    );

    unsubscribes.push(
      listen<{ error: string }>("llm_error", (event) => {
        const s = useVaaniStore.getState();
        s.failAiRun(event.payload.error);
        s.setSegmentState("frozen");
        s.setStatus(`LLM Error: ${event.payload.error}`, "error");
      })
    );

    unsubscribes.push(
      listen<ConnectionStatus>("connection_status", (event) => {
        const { audio, asr } = event.payload;
        useVaaniStore.getState().setConnectionStatus(audio, asr);
      })
    );

    unsubscribes.push(
      listen<StatusEvent>("status_update", (event) => {
        const { message, type } = event.payload;
        const s = useVaaniStore.getState();
        s.setStatus(message, type);
        if (type !== "error") setTimeout(() => s.setStatus(null), 5000);
      })
    );

    return () => {
      unsubscribes.forEach((promise) => promise.then((fn) => fn()));
    };
  }, []);

  return (
    <div className="h-screen w-screen p-4">
      <div className="h-full w-full grid grid-rows-[auto,1fr] gap-4">
        <TopBar title={title} onRename={setNotebookTitle} />

        <div className="min-h-0 grid grid-cols-[320px_minmax(0,1fr)_340px] gap-4">
          <AiResponsesPanel />
          <LivePanel />
          <StudioPanel />
        </div>
      </div>

      {appMode === null && <ModeModal />}
      <StatusToast />
    </div>
  );
}
