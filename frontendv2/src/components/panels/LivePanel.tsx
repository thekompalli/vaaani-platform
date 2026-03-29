import { useMemo, useRef, useState, useEffect } from "react";
import ContextSpace from "./ContextSpace";
import SelectedSegmentPanel from "./SelectedSegmentPanel";
import { useVaaniStore } from "../../store/vaaniStore";

type CenterMode = "transcription" | "diarization";

export default function LivePanel() {
  const [mode, setMode] = useState<CenterMode>("transcription");

  const modeLabel = useMemo(() => (mode === "transcription" ? "Live transcription" : "Live diarization"), [mode]);
  const { liveTranscript, partialText, utterances, isAsrConnected } = useVaaniStore((s) => ({
    liveTranscript: s.liveTranscript,
    partialText: s.partialText,
    utterances: s.utterances,
    isAsrConnected: s.isAsrConnected,
  }));

  const scrollRef = useRef<HTMLDivElement>(null);

  const cleanPartial = useMemo(() => {
    if (!liveTranscript || !partialText) return partialText;
    const rawLast = liveTranscript.slice(-80).trim();
    const rawPartial = partialText.trim();
    if (!rawLast || !rawPartial) return partialText;

    const max = Math.min(rawLast.length, rawPartial.length);
    for (let len = max; len > 0; len--) {
      if (rawLast.endsWith(rawPartial.slice(0, len))) {
        return partialText.slice(len).trimStart();
      }
    }
    return partialText;
  }, [liveTranscript, partialText]);

  useEffect(() => {
    if (!scrollRef.current) return;
    if (mode !== "transcription") return;
    const el = scrollRef.current;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (!isNearBottom) return;
    el.scrollTop = el.scrollHeight;
  }, [liveTranscript, partialText, mode]);

  return (
    <section className="v2-panel min-h-0 flex flex-col">
      <div className="v2-panel-header">
        <div className="flex items-center gap-3">
          <h2 className="text-[13px] font-semibold tracking-tight">Chat</h2>
          <span className="v2-chip">{modeLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
            <button
              className={`px-3 py-1.5 text-[12px] font-semibold rounded-lg transition ${mode === "transcription" ? "bg-white/10 text-white" : "text-white/60 hover:text-white"}`}
              onClick={() => setMode("transcription")}
              type="button"
            >
              Transcript
            </button>
            <button
              className={`px-3 py-1.5 text-[12px] font-semibold rounded-lg transition ${mode === "diarization" ? "bg-white/10 text-white" : "text-white/60 hover:text-white"}`}
              onClick={() => setMode("diarization")}
              type="button"
            >
              Diarization
            </button>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="rounded-2xl border border-white/10 bg-black/20 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
          <div className="text-center">
            <div className="text-[26px] font-semibold tracking-tight text-white/90">Chat</div>
            <div className="mt-2 text-[13px] text-white/55 flex items-center justify-center gap-2">
              <span className={`h-1.5 w-1.5 rounded-full ${isAsrConnected ? "bg-emerald-400" : "bg-white/25"}`} />
              <span>{isAsrConnected ? "Streaming from ASR" : "Waiting for ASR connection"}</span>
            </div>
          </div>

          <div className="mt-6">
            <input className="v2-input" placeholder="Search within the live buffer…" />
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="text-[12px] font-semibold text-white/80">
                {mode === "transcription" ? "Live transcript" : "Diarization view"}
              </div>
              <div className="text-[11px] text-white/45">
                {mode === "transcription" ? "Continuous buffer" : "Utterance timeline"}
              </div>
            </div>

            <div
              ref={scrollRef}
              className={`max-h-[360px] overflow-y-auto px-4 py-4 ${
                mode === "transcription" ? "" : "space-y-3"
              }`}
            >
              {mode === "transcription" ? (
                liveTranscript || cleanPartial ? (
                  <p className="text-[16px] leading-relaxed whitespace-pre-wrap tracking-wide">
                    <span className="text-white/70">{liveTranscript}</span>
                    {cleanPartial && (
                      <span className="text-cyan-200 drop-shadow-[0_0_12px_rgba(34,211,238,0.25)]">
                        {liveTranscript ? " " : ""}
                        {cleanPartial}
                      </span>
                    )}
                    <span className="inline-block w-2 h-5 ml-1 bg-cyan-300/70 animate-pulse align-middle opacity-60" />
                  </p>
                ) : (
                  <div className="py-10 text-center">
                    <div className="text-[12px] font-semibold text-white/70">Listening…</div>
                    <div className="mt-1 text-[12px] text-white/45">
                      Speak or play system audio to begin transcription.
                    </div>
                  </div>
                )
              ) : utterances.length > 0 || cleanPartial ? (
                <>
                  {utterances.slice(-40).map((u) => (
                    <div
                      key={u.id}
                      className={`flex ${u.speaker % 2 === 0 ? "justify-start" : "justify-end"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl border px-4 py-3 ${
                          u.speaker % 2 === 0
                            ? "border-white/10 bg-white/5"
                            : "border-cyan-500/20 bg-cyan-500/10"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-[11px] font-semibold text-white/60">
                            {u.speaker % 2 === 0 ? "Speaker A" : "Speaker B"}
                          </div>
                          <div className="text-[10px] text-white/35">
                            {new Date(u.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </div>
                        </div>
                        <div className="mt-1 text-[13px] leading-relaxed text-white/80">{u.text}</div>
                      </div>
                    </div>
                  ))}

                  {cleanPartial && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                        <div className="text-[11px] font-semibold text-white/60">Speaker …</div>
                        <div className="mt-1 text-[13px] leading-relaxed text-white/75">
                          {cleanPartial}
                          <span className="inline-block w-2 h-4 ml-1 bg-white/40 animate-pulse align-middle opacity-60" />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-10 text-center">
                  <div className="text-[12px] font-semibold text-white/70">No utterances yet</div>
                  <div className="mt-1 text-[12px] text-white/45">Switch to Transcript to see the buffer.</div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
            <ContextSpace />
          </div>

          <div className="mt-4">
            <SelectedSegmentPanel />
          </div>
        </div>
      </div>
    </section>
  );
}
