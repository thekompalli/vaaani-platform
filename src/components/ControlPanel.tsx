import { useSegment } from "../hooks/useSegment";
import { useAppStore } from "../stores/appStore";
import { invoke } from "@tauri-apps/api/core";

export function ControlPanel() {
  const {
    toggleSegment,
    discardSegment,
    sendToLlm,
    segmentText,
    isIdle,
    isCapturing,
    isFrozen,
    isInferencing,
  } = useSegment();

  const { settings, setSettings } = useAppStore();

  const handleAutoSendToggle = async () => {
    const newSettings = {
      ...settings,
      auto_send_on_stop: !settings.auto_send_on_stop,
    };
    setSettings(newSettings);
    await invoke("set_auto_send", { enabled: newSettings.auto_send_on_stop });
  };

  return (
    <div className="glass-panel rounded-full px-6 py-3 flex items-center gap-6 shadow-cyber-floating border border-white/5 bg-void-800/80 backdrop-blur-xl transition-all duration-300 hover:border-white/10">

      {/* Main Action Button */}
      <button
        onClick={toggleSegment}
        disabled={isInferencing || isFrozen}
        className={`
          relative group px-6 py-2.5 rounded-full font-bold text-sm tracking-wide transition-all duration-300 overflow-hidden
          ${isIdle
            ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] border border-emerald-400/20"
            : isCapturing
              ? "bg-transparent text-red-500 border border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.2)] animate-pulse"
              : "bg-slate-700 text-slate-400 cursor-not-allowed border border-slate-600"
          }
        `}
      >
        <span className="relative z-10 flex items-center gap-2">
          {isCapturing && <span className="w-2 h-2 bg-red-500 rounded-full animate-ping" />}
          {isIdle
            ? "INITIATE CAPTURE"
            : isCapturing
              ? "STOP TRANSMISSION"
              : isFrozen
                ? "READY TO UPLINK"
                : "PROCESSING"}
        </span>
        {isIdle && <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />}
      </button>

      {/* Secondary Actions Row */}
      <div className="flex items-center gap-2 border-l border-white/10 pl-6">
        {/* New Capture Button */}
        {isFrozen && (
          <button
            onClick={async () => {
              await discardSegment();
              setTimeout(() => toggleSegment(), 100);
            }}
            className="p-2.5 rounded-full bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all hover:scale-110"
            title="New Capture"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        )}

        {/* Send to LLM Button */}
        {isFrozen && (
          <button
            onClick={() => sendToLlm()}
            disabled={!segmentText}
            className={`p-2.5 rounded-full border transition-all hover:scale-110 ${segmentText
              ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/20 hover:shadow-[0_0_15px_rgba(34,211,238,0.3)]"
              : "bg-slate-700/50 text-slate-500 border-slate-600 cursor-not-allowed"
              }`}
            title="Send to Neural Net"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </button>
        )}

        {/* Discard Button */}
        {(isFrozen || isCapturing) && (
          <button
            onClick={discardSegment}
            className="p-2.5 rounded-full bg-slate-700/30 text-slate-400 hover:bg-red-500/10 hover:text-red-400 border border-white/5 hover:border-red-500/30 transition-all hover:scale-110"
            title={isFrozen ? "Clear Segment" : "Discard Capture"}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>

      {/* Auto-Send Toggle */}
      <div className="flex items-center gap-3 border-l border-white/10 pl-6">
        <label className="flex items-center gap-2 cursor-pointer group">
          <div className={`w-10 h-5 rounded-full p-1 transition-colors ${settings.auto_send_on_stop ? "bg-cyan-500/20 border border-cyan-500/50" : "bg-slate-700 border border-slate-600"}`}>
            <div className={`w-3 h-3 rounded-full bg-current transition-all ${settings.auto_send_on_stop ? "translate-x-5 text-cyan-400" : "text-slate-400"}`} />
          </div>
          <input
            type="checkbox"
            checked={settings.auto_send_on_stop}
            onChange={handleAutoSendToggle}
            className="hidden"
          />
          <span className="text-xs font-medium text-slate-400 group-hover:text-cyan-400 transition-colors">
            AUTO-UPLINK
          </span>
        </label>
      </div>

      {/* Key Hint */}
      <div className="border-l border-white/10 pl-6 text-[10px] text-slate-500 font-mono hidden xl:block">
        PRESS <span className="text-slate-300">{settings.hotkey.replace(/\+/g, ' + ')}</span>
      </div>
    </div>
  );
}
