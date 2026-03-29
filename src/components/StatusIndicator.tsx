import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { useAppStore } from "../stores/appStore";
import type { StatusEvent } from "../types";

interface ConnectionStatus {
  audio: boolean;
  asr: boolean;
}

export function StatusIndicator() {
  const {
    isAudioCapturing,
    isAsrConnected,
    segmentState,
    statusMessage,
    statusType,
    setStatus,
    setConnectionStatus,
  } = useAppStore();

  // Listen for connection status updates
  useEffect(() => {
    const unlistenConnection = listen<ConnectionStatus>("connection_status", (event) => {
      const { audio, asr } = event.payload;
      setConnectionStatus(audio, asr);
    });

    return () => {
      unlistenConnection.then((fn) => fn());
    };
  }, [setConnectionStatus]);

  // Listen for status messages
  useEffect(() => {
    const unlistenStatus = listen<StatusEvent>("status_update", (event) => {
      const { message, type } = event.payload;
      setStatus(message, type);

      // Auto-clear status after 5 seconds for non-error messages
      if (type !== "error") {
        setTimeout(() => setStatus(null), 5000);
      }
    });

    return () => {
      unlistenStatus.then((fn) => fn());
    };
  }, [setStatus]);

  const getStateLabel = () => {
    switch (segmentState) {
      case "idle":
        return "Ready";
      case "capturing":
        return "Listening...";
      case "frozen":
        return "Segment Captured";
      case "inferencing":
        return "Processing...";
      default:
        return "Unknown";
    }
  };

  const getStateColor = () => {
    switch (segmentState) {
      case "idle":
        return "bg-slate-500";
      case "capturing":
        return "bg-red-500 recording-indicator";
      case "frozen":
        return "bg-amber-500";
      case "inferencing":
        return "bg-blue-500 animate-pulse";
      default:
        return "bg-slate-500";
    }
  };

  return (
    <div className="flex items-center justify-between p-4 glass rounded-lg mb-4 min-w-[300px]">
      <div className="flex items-center space-x-4">
        {/* Segment State */}
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${getStateColor()}`} />
          <span className="text-sm font-medium">{getStateLabel()}</span>
        </div>

        {/* Connection Status */}
        <div className="flex items-center space-x-3 text-xs text-slate-400">
          <div className="flex items-center space-x-1">
            <div
              className={`w-2 h-2 rounded-full ${isAudioCapturing ? "bg-green-500" : "bg-slate-600"
                }`}
            />
            <span>Audio</span>
          </div>
          <div className="flex items-center space-x-1">
            <div
              className={`w-2 h-2 rounded-full ${isAsrConnected ? "bg-green-500" : "bg-slate-600"
                }`}
            />
            <span>ASR</span>
          </div>
        </div>
      </div>

      {/* Status Message */}
      {statusMessage && (
        <div
          className={`text-sm px-3 py-1 rounded ${statusType === "error"
            ? "bg-red-500/20 text-red-400"
            : statusType === "success"
              ? "bg-green-500/20 text-green-400"
              : statusType === "warning"
                ? "bg-amber-500/20 text-amber-400"
                : "bg-blue-500/20 text-blue-400"
            }`}
        >
          {statusMessage}
        </div>
      )}

      {/* Hotkey Hint */}
      <div className="text-xs text-slate-500 ml-4">
        Press <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">Ctrl+Alt+Space</kbd>
      </div>
    </div>
  );
}
