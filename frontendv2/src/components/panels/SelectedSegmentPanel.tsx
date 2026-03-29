import { useMemo } from "react";
import { useVaaniStore } from "../../store/vaaniStore";
import { discardSegment, sendSegmentToAi, startNewCapture, toggleSegment } from "../../lib/actions";

function badgeFor(state: string) {
  switch (state) {
    case "capturing":
      return "border-red-500/30 bg-red-500/10 text-red-200";
    case "frozen":
      return "border-amber-500/30 bg-amber-500/10 text-amber-200";
    case "inferencing":
      return "border-violet-500/30 bg-violet-500/10 text-violet-200";
    default:
      return "border-white/10 bg-white/5 text-white/70";
  }
}

export default function SelectedSegmentPanel() {
  const { segmentState, segmentText, segmentPartial, settings } = useVaaniStore((s) => ({
    segmentState: s.segmentState,
    segmentText: s.segmentText,
    segmentPartial: s.segmentPartial,
    settings: s.settings,
  }));

  const wordCount = useMemo(() => {
    const full = [segmentText, segmentState === "capturing" ? segmentPartial : ""].filter(Boolean).join(" ");
    return full.split(/\s+/).filter(Boolean).length;
  }, [segmentText, segmentPartial, segmentState]);

  const canSend = segmentState === "frozen" && segmentText.trim().length > 0;
  const isCapturing = segmentState === "capturing";
  const isInferencing = segmentState === "inferencing";

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-[12px] font-semibold text-white/85">Current segment</div>
            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badgeFor(segmentState)}`}>
              {segmentState}
            </span>
            <span className="hidden md:inline-flex rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/55">
              {wordCount} words
            </span>
          </div>
          <div className="mt-0.5 text-[12px] text-white/45">
            {isCapturing
              ? `Capturing… press ${settings.hotkey} to stop.`
              : canSend
                ? "Frozen and ready for Studio or AI."
                : "Press your hotkey to start a segment capture."}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            className="v2-button"
            type="button"
            disabled={isInferencing}
            onClick={() => {
              if (segmentState === "idle" || segmentState === "capturing") toggleSegment();
              else if (segmentState === "frozen") startNewCapture();
            }}
          >
            {segmentState === "idle" ? "Capture" : segmentState === "capturing" ? "Stop" : "New"}
          </button>
          <button
            className="v2-button v2-button-primary"
            type="button"
            disabled={!canSend || isInferencing}
            onClick={() => sendSegmentToAi({ title: "Segment response", source: "segment" })}
          >
            Send to AI
          </button>
          <button
            className="v2-button"
            type="button"
            disabled={(segmentState === "idle" && !segmentText) || isInferencing}
            onClick={() => discardSegment()}
          >
            Discard
          </button>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4 text-[13px] leading-relaxed text-white/80 whitespace-pre-wrap">
        {segmentText ? (
          <>
            <span>{segmentText}</span>
            {isCapturing && segmentPartial && (
              <span className="text-white/55 italic">
                {segmentText ? " " : ""}
                {segmentPartial}
              </span>
            )}
            {isCapturing && <span className="inline-block w-2 h-5 ml-1 bg-red-400/70 animate-pulse align-middle opacity-60" />}
          </>
        ) : isCapturing ? (
          <span className="text-white/45">Capturing…</span>
        ) : (
          <span className="text-white/40">No segment selected.</span>
        )}
      </div>
    </div>
  );
}
