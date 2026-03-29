import { useMemo } from "react";
import { STUDIO_TEMPLATES, type StudioTemplate } from "../../lib/studioTemplates";
import { clearLiveBuffer, runStudioTemplate, setAutoSend } from "../../lib/actions";
import { useVaaniStore } from "../../store/vaaniStore";

function iconFor(template: StudioTemplate) {
  const common = "h-8 w-8 rounded-xl grid place-items-center border shadow-[0_10px_30px_rgba(0,0,0,0.35)]";
  const tone =
    template.accent === "violet"
      ? "border-violet-500/30 bg-violet-500/10 text-violet-200"
      : template.accent === "cyan"
        ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-100"
        : template.accent === "amber"
          ? "border-amber-500/30 bg-amber-500/10 text-amber-100"
          : "border-white/10 bg-white/5 text-white/75";
  return (
    <div className={`${common} ${tone}`} aria-hidden>
      <span className="text-[12px] font-black tracking-tight">{template.label.slice(0, 1)}</span>
    </div>
  );
}

function section(title: string, items: StudioTemplate[]) {
  return (
    <div key={title}>
      <div className="px-1 pb-2 pt-3 text-[11px] font-semibold text-white/50 tracking-widest uppercase">
        {title}
      </div>
      <div className="grid grid-cols-1 gap-2">
        {items.map((t) => (
          <button
            key={t.id}
            className="group w-full text-left rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-3 transition hover:bg-white/[0.04] hover:border-white/20"
            type="button"
            onClick={() => runStudioTemplate(t)}
          >
            <div className="flex items-start gap-3">
              {iconFor(t)}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[12px] font-semibold text-white/85">{t.label}</div>
                  <div className="text-[11px] text-white/35 group-hover:text-white/55 transition">↗</div>
                </div>
                <div className="mt-0.5 text-[11px] text-white/45 group-hover:text-white/60 transition">
                  {t.description}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function StudioPanel() {
  const { settings, isAsrConnected, isAudioCapturing, liveTranscript } = useVaaniStore((s) => ({
    settings: s.settings,
    isAsrConnected: s.isAsrConnected,
    isAudioCapturing: s.isAudioCapturing,
    liveTranscript: s.liveTranscript,
  }));

  const grouped = useMemo(() => {
    const byId = new Map(STUDIO_TEMPLATES.map((t) => [t.id, t]));
    const pick = (...ids: StudioTemplate["id"][]) => ids.map((id) => byId.get(id)!).filter(Boolean);
    return {
      overview: pick("audio_overview", "video_overview"),
      knowledge: pick("mind_map", "reports", "flashcards", "quiz", "infographic", "slide_deck", "data_table"),
      vaani: pick("summary", "action_items", "follow_up_email", "key_decisions", "risks"),
    };
  }, []);

  return (
    <section className="v2-panel min-h-0 flex flex-col">
      <div className="v2-panel-header">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-semibold tracking-tight">Studio</h2>
          <span className="v2-chip">generate</span>
        </div>
        <button className="v2-button" type="button">
          Add note
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <div className="pt-3">
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[12px] font-semibold text-white/80">VAANI controls</div>
                <div className="mt-0.5 text-[11px] text-white/45">
                  Audio:{" "}
                  <span className={isAudioCapturing ? "text-emerald-200" : "text-white/55"}>
                    {isAudioCapturing ? "on" : "off"}
                  </span>{" "}
                  • ASR:{" "}
                  <span className={isAsrConnected ? "text-emerald-200" : "text-white/55"}>
                    {isAsrConnected ? "connected" : "offline"}
                  </span>
                </div>
              </div>
              <span className="v2-chip">
                <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
                {settings.hotkey}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="text-[11px] text-white/55">Auto‑uplink on stop</div>
              <button
                type="button"
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  settings.auto_send_on_stop
                    ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-100"
                    : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10"
                }`}
                onClick={() => setAutoSend(!settings.auto_send_on_stop)}
              >
                {settings.auto_send_on_stop ? "Enabled" : "Disabled"}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button className="v2-button" type="button" onClick={() => clearLiveBuffer()}>
                Clear buffers
              </button>
              <button
                className="v2-button"
                type="button"
                onClick={() => navigator.clipboard.writeText(liveTranscript || "")}
                disabled={!liveTranscript}
              >
                Copy transcript
              </button>
            </div>
          </div>
        </div>

        {section("Overview", grouped.overview)}
        {section("Studio", grouped.knowledge)}
        {section("VAANI", grouped.vaani)}

        <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="text-[12px] font-semibold text-white/80">Studio output will be saved here</div>
          <div className="mt-1 text-[12px] text-white/45 leading-relaxed">
            Select a Studio tool to transform the currently frozen segment (or your transcript) into a structured artifact.
          </div>
        </div>
      </div>
    </section>
  );
}
