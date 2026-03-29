import { invoke } from "@tauri-apps/api/core";
import { streamOpenRouter } from "./openRouterClient";
import type { ContextDocument, SegmentStateInfo } from "../types";
import type { StudioTemplate } from "./studioTemplates";
import { buildContextBlock, buildSessionContextDocument } from "./context";
import { useVaaniStore, type ContextItem, type ContextKind } from "../store/vaaniStore";

function normalizeError(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error);
  } catch {
    return "Unknown error";
  }
}

export async function discardSegment(): Promise<void> {
  const s = useVaaniStore.getState();
  try {
    const result = await invoke<SegmentStateInfo>("discard_segment");
    s.setSegmentState(result.state);
    s.setSegmentText(result.segment_text);
    s.setSegmentPartial("");
    s.setStatus("Segment cleared", "success");
  } catch (error) {
    console.error("discardSegment failed:", error);
    s.setStatus(`Discard failed: ${normalizeError(error)}`, "error");
  }
}

export async function toggleSegment(): Promise<void> {
  const s = useVaaniStore.getState();
  const prevState = s.segmentState;
  const prevText = s.segmentText;
  const prevPartial = s.segmentPartial;

  try {
    const result = await invoke<SegmentStateInfo>("toggle_segment");
    s.setSegmentState(result.state);

    if (prevState === "idle" && result.state === "capturing") {
      s.setSegmentText("");
      s.setSegmentPartial("");
      s.setCaptureStartEventId(s.lastEventId);
      s.setSkipNextFinalization(true);
      s.setStatus("Capturing segment…", "info");
      return;
    }

    if (prevState === "capturing" && result.state === "frozen") {
      let finalText = prevText;
      const partial = prevPartial.trim();
      if (partial) finalText = finalText ? `${finalText} ${partial}` : partial;

      s.setSegmentText(finalText);
      s.setSegmentPartial("");

      try {
        await invoke("set_segment_text", { text: finalText });
      } catch (error) {
        console.warn("Failed to sync segment text to backend:", error);
      }

      s.setStatus("Segment frozen", "success");

      if (s.settings.auto_send_on_stop && finalText.trim()) {
        await sendSegmentToAi({ title: "Auto uplink", source: "segment" });
      }
      return;
    }

    // Fallback: use backend snapshot
    s.setSegmentText(result.segment_text);
  } catch (error) {
    console.error("toggleSegment failed:", error);
    s.setStatus(`Toggle failed: ${normalizeError(error)}`, "error");
  }
}

export async function startNewCapture(): Promise<void> {
  const s = useVaaniStore.getState();
  if (s.segmentState === "inferencing") return;
  if (s.segmentState === "frozen") {
    await discardSegment();
    // tiny delay to let UI settle
    await new Promise((r) => setTimeout(r, 80));
  }
  await toggleSegment();
}

export async function sendSegmentToAi(options?: { title?: string; source?: "segment" | "transcript" }): Promise<void> {
  const s = useVaaniStore.getState();
  const title = options?.title ?? "AI response";

  const segment = s.segmentText.trim();
  const transcript = s.liveTranscript.trim();
  const source = options?.source ?? (segment ? "segment" : "transcript");
  const payloadText = source === "segment" ? segment : transcript;

  if (!payloadText) {
    s.setStatus("Nothing to send yet.", "warning");
    return;
  }

  try {
    if (s.settings.app_mode === "cloud") {
      const prevSegmentState = s.segmentState;
      const contextBlock = getActiveContextBlockForPrompt();
      const prompt = contextBlock ? `${contextBlock}\n\n${payloadText}` : payloadText;
      s.startAiRun(title, source);
      s.setSegmentState("inferencing");
      await streamOpenRouter(s.settings.openrouter, s.settings.openrouter.system_prompt, prompt, {
        onToken: (token) => useVaaniStore.getState().appendAiToken(token),
        onComplete: () => {
          const st = useVaaniStore.getState();
          st.finishAiRun();
          st.setSegmentState(prevSegmentState);
        },
        onError: (error) => {
          const st = useVaaniStore.getState();
          st.failAiRun(error);
          st.setSegmentState(prevSegmentState);
          st.setStatus(`LLM Error: ${error}`, "error");
        },
      });
      return;
    }

    // Local (Ollama) via backend.
    if (!segment || s.segmentState !== "frozen") {
      s.setStatus("Freeze a segment to send in local mode.", "warning");
      return;
    }

    s.startAiRun(title, "segment");
    s.setSegmentState("inferencing");
    await invoke("send_to_llm", { prompt: null });
  } catch (error) {
    const message = normalizeError(error);
    s.failAiRun(message);
    s.setSegmentState("frozen");
    s.setStatus(`LLM Error: ${message}`, "error");
  }
}

export async function runStudioTemplate(template: StudioTemplate): Promise<void> {
  const s = useVaaniStore.getState();
  const segment = s.segmentText.trim();
  const transcript = s.liveTranscript.trim();
  const source: "segment" | "transcript" = segment ? "segment" : "transcript";
  const sourceText = source === "segment" ? segment : transcript;

  if (!sourceText) {
    s.setStatus("Capture a segment or generate some transcript first.", "warning");
    return;
  }

  const userPrompt = template.prompt.replace("{segment}", sourceText);

  try {
    if (s.settings.app_mode === "cloud") {
      const prevSegmentState = s.segmentState;
      const contextBlock = getActiveContextBlockForPrompt();
      const prompt = contextBlock ? `${contextBlock}\n\n${userPrompt}` : userPrompt;
      s.startAiRun(template.label, source);
      s.setSegmentState("inferencing");
      await streamOpenRouter(s.settings.openrouter, s.settings.openrouter.system_prompt, prompt, {
        onToken: (token) => useVaaniStore.getState().appendAiToken(token),
        onComplete: () => {
          const st = useVaaniStore.getState();
          st.finishAiRun();
          st.setSegmentState(prevSegmentState);
        },
        onError: (error) => {
          const st = useVaaniStore.getState();
          st.failAiRun(error);
          st.setSegmentState(prevSegmentState);
          st.setStatus(`LLM Error: ${error}`, "error");
        },
      });
      return;
    }

    if (s.segmentState !== "frozen" || !segment) {
      s.setStatus("Freeze a segment to use Studio tools in local mode.", "warning");
      return;
    }

    s.startAiRun(template.label, "segment");
    s.setSegmentState("inferencing");

    const contextBlock = getActiveContextBlockForPrompt();
    const prompt = contextBlock ? `${contextBlock}\n\n${template.prompt}` : template.prompt;
    await invoke("send_to_llm", { prompt });
  } catch (error) {
    const message = normalizeError(error);
    s.failAiRun(message);
    s.setSegmentState("frozen");
    s.setStatus(`Studio failed: ${message}`, "error");
  }
}

export async function setAutoSend(enabled: boolean): Promise<void> {
  const s = useVaaniStore.getState();
  s.patchSettings({ auto_send_on_stop: enabled });
  try {
    await invoke("set_auto_send", { enabled });
    s.setStatus(enabled ? "Auto uplink enabled" : "Auto uplink disabled", "success");
  } catch (error) {
    const message = normalizeError(error);
    s.setStatus(`Failed to update auto-uplink: ${message}`, "error");
  }
}

export async function clearLiveBuffer(): Promise<void> {
  const s = useVaaniStore.getState();
  s.resetBuffers();
  try {
    await invoke("clear_live_transcript");
  } catch (error) {
    console.warn("Failed to clear backend transcript:", error);
  }
  s.setStatus("Cleared live buffers", "success");
}

function createId(prefix: string) {
  const rand = Math.random().toString(16).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function inferKindFromFile(file: File): ContextKind {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "pdf";
  return "text";
}

function getActiveContexts(s: ReturnType<typeof useVaaniStore.getState>): ContextItem[] {
  const set = new Set(s.activeContextIds);
  return s.contexts.filter((c) => set.has(c.id));
}

export async function syncSessionContextToBackend(): Promise<void> {
  const s = useVaaniStore.getState();
  const active = getActiveContexts(s);
  const doc = buildSessionContextDocument(active);

  try {
    if (!doc) {
      await invoke("clear_context_document");
      s.setContextDoc(null);
      return;
    }

    await invoke("set_context_document", { name: doc.name, content: doc.content });
    s.setContextDoc({ name: doc.name, content: doc.content });
  } catch (error) {
    console.warn("Failed to sync session context:", error);
  }
}

export async function toggleContextForSession(contextId: string): Promise<void> {
  const s = useVaaniStore.getState();
  s.toggleContextActive(contextId);
  await syncSessionContextToBackend();
}

export async function clearSessionContexts(): Promise<void> {
  const s = useVaaniStore.getState();
  s.clearActiveContexts();
  await syncSessionContextToBackend();
}

export async function applyContextPack(packId: string): Promise<void> {
  const s = useVaaniStore.getState();
  s.applyContextPack(packId);
  await syncSessionContextToBackend();
}

export async function renameContextInVault(contextId: string, title: string): Promise<void> {
  const s = useVaaniStore.getState();
  const t = title.trim();
  if (!t) return;
  s.updateContext(contextId, { title: t, updatedAt: Date.now() });
  await syncSessionContextToBackend();
}

export async function deleteContextFromVault(contextId: string): Promise<void> {
  const s = useVaaniStore.getState();
  s.removeContext(contextId);
  await syncSessionContextToBackend();
  s.setStatus("Context deleted", "success");
}

export async function addContextToVaultFromText(
  title: string,
  content: string,
  options?: { activate?: boolean; kind?: ContextKind; tags?: string[] }
): Promise<void> {
  const s = useVaaniStore.getState();
  const item: ContextItem = {
    id: createId("ctx"),
    title: title.trim() || "untitled",
    kind: options?.kind ?? "text",
    origin: "paste",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    content,
    tags: options?.tags ?? [],
  };

  s.addContext(item);
  if (options?.activate) s.toggleContextActive(item.id);

  await syncSessionContextToBackend();
  s.setStatus("Added to context vault", "success");
}

export async function addContextToVaultFromFile(
  file: File,
  options?: { activate?: boolean; tags?: string[] }
): Promise<void> {
  const s = useVaaniStore.getState();
  const kind = inferKindFromFile(file);

  try {
    if (kind === "pdf") {
      // Use backend PDF extractor, then restore session context immediately.
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      const base64Data = btoa(binary);

      await invoke("set_context_from_pdf", { name: file.name, base64Data });
      const doc = await invoke<ContextDocument | null>("get_context_document");
      if (!doc?.content?.trim()) throw new Error("No text extracted from PDF");

      const item: ContextItem = {
        id: createId("ctx"),
        title: file.name,
        kind: "pdf",
        origin: "upload",
        createdAt: Date.now(),
        updatedAt: Date.now(),
        content: doc.content,
        tags: options?.tags ?? [],
      };

      s.addContext(item);
      if (options?.activate) s.toggleContextActive(item.id);

      await syncSessionContextToBackend();
      s.setStatus("PDF added to context vault", "success");
      return;
    }

    const text = await file.text();
    const item: ContextItem = {
      id: createId("ctx"),
      title: file.name,
      kind: "text",
      origin: "upload",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      content: text,
      tags: options?.tags ?? [],
    };

    s.addContext(item);
    if (options?.activate) s.toggleContextActive(item.id);

    await syncSessionContextToBackend();
    s.setStatus("Added to context vault", "success");
  } catch (error) {
    const message = normalizeError(error);
    s.setStatus(`Context add failed: ${message}`, "error");
    await syncSessionContextToBackend().catch(() => undefined);
  }
}

export function getActiveContextBlockForPrompt(): string | null {
  const s = useVaaniStore.getState();
  return buildContextBlock(getActiveContexts(s));
}
