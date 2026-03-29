import { useSegment } from "../hooks/useSegment";

export function CapturedSegment() {
  const {
    segmentText,
    segmentPartial,
    isCapturing,
    isFrozen,
    isInferencing,
    discardSegment,
  } = useSegment();

  const getBorderColor = () => {
    if (isCapturing) return "border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.3)] bg-red-500/5";
    if (isFrozen) return "border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.3)] bg-amber-500/5";
    if (isInferencing) return "border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.3)] bg-cyan-500/5";
    return "border-white/10 bg-void-800/40";
  };

  if (!segmentText && !isCapturing) return null;

  return (
    <div
      className={`relative backdrop-blur-xl rounded-xl p-6 border transition-all duration-300 ${getBorderColor()} group`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {isCapturing && (
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
          )}
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            {isCapturing ? "Recording Segment" : "Captured Memory"}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {segmentText && (
            <span className="text-[10px] font-mono text-slate-500 bg-black/20 px-2 py-1 rounded">
              {segmentText.split(/\s+/).filter(Boolean).length} WORDS
            </span>
          )}

          {(segmentText || isCapturing) && (
            <button
              onClick={discardSegment}
              className="text-[10px] uppercase tracking-wider text-slate-500 hover:text-red-400 transition-colors"
              title="Clear captured text"
            >
              CLEAR
            </button>
          )}
        </div>
      </div>

      <div className="max-h-[200px] overflow-y-auto scrollbar-hide mask-gradient-to-t">
        <p className="text-lg md:text-xl font-medium text-slate-100 leading-relaxed drop-shadow-md">
          {segmentText}
          {isCapturing && segmentPartial && (
            <span className="text-slate-400 italic">
              {segmentText ? " " : ""}{segmentPartial}
            </span>
          )}
          {isCapturing && <span className="inline-block w-2 h-5 ml-1 bg-red-500 animate-pulse align-middle" />}
        </p>
      </div>

      {/* Decorative corners */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-current opacity-50 rounded-tl" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-current opacity-50 rounded-tr" />
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-current opacity-50 rounded-bl" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-current opacity-50 rounded-br" />
    </div>
  );
}
