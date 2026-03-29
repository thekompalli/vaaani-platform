import { useMemo } from "react";
import { useVaaniStore } from "../../store/vaaniStore";

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function AiResponsesPanel() {
  const { aiRuns, activeAiRunId, clearAiRuns, settings } = useVaaniStore((s) => ({
    aiRuns: s.aiRuns,
    activeAiRunId: s.activeAiRunId,
    clearAiRuns: s.clearAiRuns,
    settings: s.settings,
  }));

  const modeLabel = useMemo(() => {
    if (settings.app_mode === "local") return "Local (Ollama)";
    if (settings.app_mode === "cloud") return "Cloud (OpenRouter)";
    return "No mode";
  }, [settings.app_mode]);

  return (
    <section className="v2-panel min-h-0 flex flex-col">
      <div className="v2-panel-header">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-semibold tracking-tight">AI live responses</h2>
          <span className="v2-chip">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                settings.app_mode ? "bg-emerald-400" : "bg-white/30"
              }`}
            />
            {modeLabel}
          </span>
        </div>
        <button className="v2-button" type="button" onClick={clearAiRuns} disabled={aiRuns.length === 0}>
          Clear
        </button>
      </div>

      <div className="min-h-0 flex-1 p-3 overflow-y-auto space-y-2">
        {aiRuns.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="text-[12px] font-semibold text-white/85">Awaiting responses</div>
            <div className="mt-1 text-[12px] text-white/50 leading-relaxed">
              Send a segment to AI or run a Studio tool to see live outputs here.
            </div>
          </div>
        ) : (
          aiRuns.map((run) => (
            <div
              key={run.id}
              className={`rounded-xl border p-3 transition ${
                run.id === activeAiRunId
                  ? "border-violet-500/35 bg-violet-500/5"
                  : "border-white/10 bg-white/5"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        run.status === "streaming"
                          ? "bg-emerald-400 animate-pulse"
                          : run.status === "error"
                            ? "bg-red-400"
                            : "bg-white/30"
                      }`}
                    />
                    <div className="text-[12px] font-semibold text-white/90 truncate">{run.title}</div>
                  </div>
                  <div className="mt-0.5 text-[11px] text-white/45">
                    {run.source} • {formatTime(run.createdAt)}
                  </div>
                </div>

                <button
                  className="v2-button px-2 py-1.5 text-[11px]"
                  type="button"
                  onClick={() => navigator.clipboard.writeText(run.content || "")}
                  disabled={!run.content}
                  title="Copy"
                >
                  Copy
                </button>
              </div>

              <div className="mt-2 text-[12px] leading-relaxed whitespace-pre-wrap text-white/80">
                {run.content || (
                  <span className="text-white/35">
                    {run.status === "streaming" ? "Generating…" : "No content."}
                  </span>
                )}
              </div>

              {run.status === "error" && run.error && (
                <div className="mt-2 text-[11px] text-red-200/90">{run.error}</div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
