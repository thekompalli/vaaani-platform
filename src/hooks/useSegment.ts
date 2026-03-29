import { useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useAppStore } from "../stores/appStore";
import type { SegmentStateInfo } from "../types";

export function useSegment() {
  const {
    segmentState,
    segmentText,
    segmentPartial,
    setSegmentState,
    setSegmentText,
    setSegmentPartial,
    setLlmResponse,
    settings,
    lastEventId,
    setCaptureStartEventId,
    setSkipNextFinalization,
  } = useAppStore();

  // Listen for segment state changes from backend
  useEffect(() => {
    const unlistenPromise = listen<SegmentStateInfo>("segment_state_changed", (event) => {
      const { state, segment_text } = event.payload;
      setSegmentState(state);
      setSegmentText(segment_text);
    });

    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, [setSegmentState, setSegmentText]);

  const toggleSegment = useCallback(async () => {
    try {
      // Get current state before toggle
      const prevState = segmentState;
      const currentPartial = segmentPartial;
      const currentText = segmentText;

      const result = await invoke<SegmentStateInfo>("toggle_segment");
      setSegmentState(result.state);

      // If transitioning from Idle to Capturing, clear everything for fresh start
      if (prevState === "idle" && result.state === "capturing") {
        setSegmentText("");
        setSegmentPartial("");
        setLlmResponse("");
        // Set capture start event ID to ignore any events that occurred before this moment
        setCaptureStartEventId(lastEventId);
        // Skip the next finalization - it's from audio that was being processed before capture started
        setSkipNextFinalization(true);
        console.log("Starting fresh capture, will skip first finalization");
      }
      // If transitioning from Capturing to Frozen, include any pending partial text
      else if (prevState === "capturing" && result.state === "frozen") {
        let finalText = currentText;

        // Include segment partial if exists
        if (currentPartial.trim()) {
          finalText = currentText
            ? `${currentText} ${currentPartial.trim()}`
            : currentPartial.trim();
          console.log("Including partial text in segment:", finalText);
        }

        setSegmentText(finalText);
        setSegmentPartial(""); // Clear partial

        // Also update backend
        if (finalText) {
          await invoke("set_segment_text", { text: finalText });
        }

        // Check if we should auto-send to LLM
        if (settings.auto_send_on_stop && finalText) {
          await sendToLlm();
        }
      } else {
        setSegmentText(result.segment_text);
      }
    } catch (error) {
      console.error("Failed to toggle segment:", error);
    }
  }, [segmentState, segmentText, segmentPartial, setSegmentState, setSegmentText, setSegmentPartial, setLlmResponse, settings.auto_send_on_stop, lastEventId, setCaptureStartEventId, setSkipNextFinalization]);

  const discardSegment = useCallback(async () => {
    try {
      const result = await invoke<SegmentStateInfo>("discard_segment");
      setSegmentState(result.state);
      setSegmentText(result.segment_text);
      setSegmentPartial("");
      setLlmResponse("");
    } catch (error) {
      console.error("Failed to discard segment:", error);
    }
  }, [setSegmentState, setSegmentText, setSegmentPartial, setLlmResponse]);

  const sendToLlm = useCallback(
    async (customPrompt?: string) => {
      // Allow sending if explicit prompt is provided (e.g. from right-click selection)
      // OR if we are in frozen state (normal flow)
      if (!customPrompt && segmentState !== "frozen") {
        console.warn("Can only send to LLM when segment is frozen, unless using custom prompt");
        return;
      }

      const { setSegmentState: updateState, setStatus } = useAppStore.getState();

      try {
        setLlmResponse("");
        updateState("inferencing");

        // Check app_mode to determine which LLM to use
        const appMode = settings.app_mode;

        if (appMode === "cloud") {
          // Use OpenRouter
          const { sendToOpenRouter } = await import("../services/openRouterClient");
          await sendToOpenRouter(
            settings.openrouter,
            settings.openrouter.system_prompt,
            customPrompt || segmentText,
            {
              onToken: (token: string) => {
                useAppStore.getState().appendToLlmResponse(token);
              },
              onComplete: () => {
                // If we started from frozen, go to idle (completed flow).
                // If we started from idle (ad-hoc), stay idle or return to capturing if needed?
                // For now, always go to idle as inferencing is done.
                // Actually, if we were capturing -> ad-hoc send -> return to capturing?
                // The requirement is just to show the response.
                updateState("idle");
              },
              onError: (error: string) => {
                console.error("OpenRouter error:", error);
                setStatus(`LLM Error: ${error}`, "error");
                updateState("frozen");
              },
            }
          );
        } else {
          // Use local Ollama via Tauri backend
          await invoke("send_to_llm", { customPrompt: customPrompt || null });
        }
      } catch (error) {
        console.error("Failed to send to LLM:", error);
        setStatus(`LLM Error: ${error}`, "error");
        updateState("frozen");
      }
    },
    [segmentState, segmentText, settings, setLlmResponse]
  );

  return {
    segmentState,
    segmentText,
    segmentPartial,
    toggleSegment,
    discardSegment,
    sendToLlm,
    isIdle: segmentState === "idle",
    isCapturing: segmentState === "capturing",
    isFrozen: segmentState === "frozen",
    isInferencing: segmentState === "inferencing",
  };
}
