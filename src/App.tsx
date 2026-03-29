import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { LiveTranscript } from "./components/LiveTranscript";
import { CapturedSegment } from "./components/CapturedSegment";
import { LLMResponse } from "./components/LLMResponse";
import { ControlPanel } from "./components/ControlPanel";
import { SettingsPanel } from "./components/SettingsPanel";
import { ModeSelector } from "./components/ModeSelector";
import { useAppStore } from "./stores/appStore";
import type { AppMode, TranscriptEvent } from "./types";

function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { settings, setSettings, setAppMode } = useAppStore();

  // Handle mode selection
  const handleModeSelect = async (mode: AppMode) => {
    setAppMode(mode);
    // Update backend settings too
    try {
      await invoke("update_settings", { settings: { app_mode: mode } });
    } catch (error) {
      console.error("Failed to update backend mode:", error);
    }
  };

  // Load settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        // Get current frontend settings (contains app_mode and openrouter)
        const currentSettings = useAppStore.getState().settings;

        // Load backend settings (Rust doesn't have app_mode or openrouter)
        const backendSettings = await invoke<Partial<typeof settings>>("get_settings");

        // Merge: preserve frontend-only fields (app_mode, openrouter) and update backend fields
        const mergedSettings = {
          ...currentSettings, // Start with frontend defaults
          ...backendSettings, // Override with backend settings
          // Preserve frontend-only fields
          app_mode: currentSettings.app_mode,
          openrouter: currentSettings.openrouter,
        };

        setSettings(mergedSettings);
        console.log("Settings loaded:", mergedSettings);
      } catch (error) {
        console.error("Failed to load settings:", error);
      }
    };
    loadSettings();
  }, [setSettings]);

  // Setup Transcript Listener
  useEffect(() => {
    console.log("Setting up transcript listener...");

    const unlistenPromise = listen<TranscriptEvent>("transcript_update", (event) => {
      const { id, text, is_final } = event.payload;

      const {
        appendToLiveTranscript,
        setPartialText,
        setSegmentText,
        setSegmentPartial,
        segmentState,
        segmentText,
        lastEventId,
        setLastEventId,
        skipNextFinalization,
        setSkipNextFinalization
      } = useAppStore.getState();

      // 1. Idempotency Check: Ignore duplicate events
      if (id <= lastEventId) {
        console.warn(`Duplicate event ignored: ${id} (last: ${lastEventId})`);
        return;
      }
      setLastEventId(id);

      if (is_final && text.trim()) {
        // Final result - append to transcript and clear partial
        appendToLiveTranscript(text);
        setPartialText("");

        // Only add to segment if capturing
        if (segmentState === "capturing") {
          // Skip the first finalization after starting capture - it's from before capture started
          if (skipNextFinalization) {
            console.log("Skipping first finalization (pre-capture audio):", text);
            setSkipNextFinalization(false);
            setSegmentPartial(""); // Clear any partial from before
          } else {
            // Append finalized text to segment, clear segment partial
            const newText = segmentText
              ? `${segmentText} ${text}`
              : text;
            console.log("Adding finalized to segment:", newText);
            setSegmentText(newText);
            setSegmentPartial(""); // Clear partial since it's now finalized
          }
        }
      } else if (text.trim()) {
        // Partial result - show as current recognition
        setPartialText(text);

        // Track partial for segment capture (but not if we're still skipping)
        if (segmentState === "capturing" && !skipNextFinalization) {
          setSegmentPartial(text);
        }
      }
    });

    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []); // Run once on mount

  // Show mode selector if no mode is selected yet (must be after all hooks)
  if (settings.app_mode === null) {
    return <ModeSelector onSelectMode={handleModeSelect} />;
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-void-900 text-skin-base font-sans selection:bg-cyan-500/30" data-theme={settings.theme || 'dark'}>
      {/* Background Ambience - Dynamic Opacity/Blend based on theme via CSS? No, keeping simple for now.
          Actually, let's adjust grid opacity for light mode if needed, but CSS vars handle bg.
      */}
      <div className="absolute inset-0 bg-cyber-grid opacity-20 pointer-events-none" />

      {/* Background Ambience
          Dark: Neon Screen
          Light: Subtle Warmth
          Glass: Vivid Watercolor Multiply
      */}
      <div className={`
        absolute top-[-10%] left-1/2 -translate-x-1/2 w-[800px] h-[500px] blur-[120px] rounded-full pointer-events-none transition-all duration-700
        ${settings.theme === 'glass'
          ? 'bg-fuchsia-400/40 mix-blend-multiply opacity-100'
          : settings.theme === 'light'
            ? 'bg-amber-200/60 mix-blend-multiply opacity-100' /* Warm Amber Glow */
            : 'bg-cyan-500/10 mix-blend-screen opacity-100'}
      `} />
      <div className={`
        absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] blur-[120px] rounded-full pointer-events-none transition-all duration-700
        ${settings.theme === 'glass'
          ? 'bg-amber-300/40 mix-blend-multiply opacity-100'
          : settings.theme === 'light'
            ? 'bg-orange-200/60 mix-blend-multiply opacity-100'
            : 'bg-violet-500/10 mix-blend-screen opacity-100'}
      `} />
      <div className={`
        absolute top-[20%] left-[-10%] w-[400px] h-[600px] blur-[120px] rounded-full pointer-events-none transition-all duration-700
        ${settings.theme === 'glass'
          ? 'bg-rose-400/30 mix-blend-multiply opacity-100'
          : settings.theme === 'light'
            ? 'bg-yellow-100/60 mix-blend-multiply opacity-100'
            : 'bg-indigo-500/10 mix-blend-screen opacity-100'}
      `} />

      {/* Floating Header */}
      <header className="absolute top-0 left-0 right-0 z-50 px-8 py-6 flex items-center justify-between bg-gradient-to-b from-void-900 to-transparent pointer-events-none">
        <div className="flex items-center gap-4 pointer-events-auto">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-violet-500 rounded-lg opacity-30 group-hover:opacity-70 blur transition duration-500" />
            <h1 className="relative text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-violet-400 tracking-wider">
              VAANI
            </h1>
          </div>

          {/* Mode Badge */}
          <span
            className={`text-[10px] uppercase tracking-widest px-3 py-1 rounded-full font-bold border backdrop-blur-md transition-colors ${settings.app_mode === "local"
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
              : "bg-cyan-500/10 text-cyan-400 border-cyan-500/20 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
              }`}
          >
            {settings.app_mode === "local" ? "Local Neural" : "Cloud Uplink"}
          </span>
        </div>

        <div className="flex items-center gap-4 pointer-events-auto">
          {/* StatusIndicator moved to global HUD layer */}
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-white/5 rounded-lg transition-all duration-300 hover:scale-105"
            title="Settings"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </button>
        </div>
      </header>

      {/* Global Status HUD Removed - Moved to SettingsPanel */}

      {/* Main Stage */}
      <main className="relative z-10 h-full flex pt-24 pb-8 px-8 gap-6 max-w-[1600px] mx-auto">
        {/* Left Column: Transcript stream */}
        <section className="flex-1 flex flex-col min-h-0 relative group/stage">
          <div className="flex-1 min-h-0 relative rounded-2xl border border-white/5 bg-gradient-to-b from-white/[0.02] to-transparent backdrop-blur-[2px] overflow-hidden transition-all duration-500 hover:border-white/10 flex flex-col">
            <LiveTranscript />

            {/* Captured segment stacks at the bottom */}
            <div className="z-20 p-6 shrink-0">
              <CapturedSegment />
            </div>
          </div>

          {/* Controls Dock */}
          <div className="mt-6 flex justify-center transform transition-all duration-300">
            <ControlPanel />
          </div>
        </section>

        {/* Right Column: AI Intelligence */}
        <aside className="w-[450px] shrink-0 flex flex-col">
          <div className="flex-1 rounded-2xl glass-panel overflow-hidden flex flex-col shadow-cyber-lg border-t border-white/10">
            <div className="h-1 w-full bg-gradient-to-r from-transparent via-violet-500/50 to-transparent opacity-50" />
            <LLMResponse />
          </div>
        </aside>
      </main>

      {/* Modals */}
      <SettingsPanel isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

export default App;
