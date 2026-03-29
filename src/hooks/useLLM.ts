import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { useAppStore } from "../stores/appStore";
import type { LlmTokenEvent } from "../types";

interface LlmCompleteEvent {
  response: string;
}

interface LlmErrorEvent {
  error: string;
}

export function useLLM() {
  const { llmResponse, appendToLlmResponse, setLlmResponse, setSegmentState, setStatus } =
    useAppStore();

  useEffect(() => {
    const unsubscribes: Promise<() => void>[] = [];

    // Listen for LLM tokens
    unsubscribes.push(
      listen<LlmTokenEvent>("llm_token", (event) => {
        const { token, done } = event.payload;
        if (!done && token) {
          appendToLlmResponse(token);
        }
      })
    );

    // Listen for LLM completion
    unsubscribes.push(
      listen<LlmCompleteEvent>("llm_complete", (_event) => {
        setSegmentState("idle");
      })
    );

    // Listen for LLM errors
    unsubscribes.push(
      listen<LlmErrorEvent>("llm_error", (event) => {
        console.error("LLM error:", event.payload.error);
        setStatus(`LLM Error: ${event.payload.error}`, "error");
        setSegmentState("frozen");
      })
    );

    return () => {
      unsubscribes.forEach((promise) => {
        promise.then((unlisten) => unlisten());
      });
    };
  }, [appendToLlmResponse, setSegmentState, setStatus]);

  const clearResponse = () => {
    setLlmResponse("");
  };

  return {
    llmResponse,
    clearResponse,
  };
}
