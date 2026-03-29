import { useMemo, useState } from "react";
import { useVaaniStore } from "../store/vaaniStore";

export default function ModeModal() {
  const { settings, setAppMode, patchSettings } = useVaaniStore((s) => ({
    settings: s.settings,
    setAppMode: s.setAppMode,
    patchSettings: s.patchSettings,
  }));

  const [cloudKey, setCloudKey] = useState(settings.openrouter.api_key);
  const [cloudModel, setCloudModel] = useState(settings.openrouter.model);
  const [ollamaUrl, setOllamaUrl] = useState(settings.ollama.base_url);
  const [ollamaModel, setOllamaModel] = useState(settings.ollama.model);

  const cloudReady = useMemo(() => cloudKey.trim().length > 0 && cloudModel.trim().length > 0, [cloudKey, cloudModel]);

  return (
    <div className="fixed inset-0 z-[200]">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />
      <div className="absolute inset-0 grid place-items-center p-6">
        <div className="w-full max-w-[980px] v2-panel p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[18px] font-semibold tracking-tight text-white/90">Choose your runtime</div>
              <div className="mt-1 text-[12px] text-white/55">
                You can change this later. Local mode uses Ollama. Cloud mode uses OpenRouter.
              </div>
            </div>
            <span className="v2-chip">VAANI v2</span>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <button
              type="button"
              className="text-left rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-5 hover:bg-emerald-500/10 transition"
              onClick={() => {
                patchSettings({ ollama: { ...settings.ollama, base_url: ollamaUrl, model: ollamaModel } });
                setAppMode("local");
              }}
            >
              <div className="flex items-center justify-between">
                <div className="text-[14px] font-semibold text-emerald-100">Local Neural</div>
                <div className="text-[11px] text-emerald-200/70">Ollama</div>
              </div>
              <div className="mt-1 text-[12px] text-emerald-100/70 leading-relaxed">
                Private, fast, runs on your machine. Best when you want everything local.
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2">
                <label className="text-[11px] text-emerald-200/70">
                  Ollama URL
                  <input
                    className="v2-input mt-1"
                    value={ollamaUrl}
                    onChange={(e) => setOllamaUrl(e.target.value)}
                    placeholder="http://localhost:11434"
                  />
                </label>
                <label className="text-[11px] text-emerald-200/70">
                  Model
                  <input
                    className="v2-input mt-1"
                    value={ollamaModel}
                    onChange={(e) => setOllamaModel(e.target.value)}
                    placeholder="llama3.2:3b"
                  />
                </label>
              </div>
            </button>

            <button
              type="button"
              className={`text-left rounded-2xl border p-5 transition ${
                cloudReady ? "border-cyan-500/25 bg-cyan-500/5 hover:bg-cyan-500/10" : "border-white/10 bg-white/[0.02] hover:bg-white/[0.04]"
              }`}
              onClick={() => {
                patchSettings({
                  openrouter: { ...settings.openrouter, api_key: cloudKey, model: cloudModel },
                });
                setAppMode("cloud");
              }}
            >
              <div className="flex items-center justify-between">
                <div className="text-[14px] font-semibold text-cyan-100">Cloud Uplink</div>
                <div className="text-[11px] text-cyan-200/70">OpenRouter</div>
              </div>
              <div className="mt-1 text-[12px] text-cyan-100/70 leading-relaxed">
                Best quality models, streaming responses, multi-provider flexibility.
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2">
                <label className="text-[11px] text-cyan-200/70">
                  API key
                  <input
                    className="v2-input mt-1"
                    value={cloudKey}
                    onChange={(e) => setCloudKey(e.target.value)}
                    placeholder="sk-or-…"
                  />
                </label>
                <label className="text-[11px] text-cyan-200/70">
                  Model
                  <input
                    className="v2-input mt-1"
                    value={cloudModel}
                    onChange={(e) => setCloudModel(e.target.value)}
                    placeholder="google/gemini-3-flash-preview"
                  />
                </label>
              </div>

              {!cloudReady && (
                <div className="mt-3 text-[11px] text-white/45">
                  Tip: add an API key to unlock cloud tools.
                </div>
              )}
            </button>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <div className="text-[11px] text-white/45">
              Hotkey: <span className="text-white/70">{settings.hotkey}</span>
            </div>
            <button
              type="button"
              className="v2-button"
              onClick={() => {
                // Default to local if user dismisses.
                setAppMode(settings.app_mode ?? "local");
              }}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

