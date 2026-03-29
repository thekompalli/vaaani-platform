import { useEffect, useRef } from "react";
import { useLLM } from "../hooks/useLLM";
import { useAppStore } from "../stores/appStore";

export function LLMResponse() {
  const { llmResponse, clearResponse } = useLLM();
  const { segmentState } = useAppStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  const isInferencing = segmentState === "inferencing";

  // Auto-scroll to bottom when new content arrives
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [llmResponse]);

  return (
    <div className="flex flex-col h-full bg-void-800/80 backdrop-blur-3xl relative overflow-hidden">
      {/* Intelligence Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/5 bg-void-900/50">
        <div className="flex items-center gap-3">
          <div className={`w-2 h-2 rounded-full ${isInferencing ? "bg-violet-500 animate-pulse" : "bg-slate-600"}`} />
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            System Intelligence
          </h2>
        </div>
        {llmResponse && !isInferencing && (
          <button
            onClick={clearResponse}
            className="text-[10px] uppercase tracking-wider text-slate-600 hover:text-violet-400 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Thinking State Overlay */}
      {isInferencing && !llmResponse && (
        <div className="absolute inset-0 bg-void-900/60 backdrop-blur-sm z-50 flex flex-col items-center justify-center space-y-4">
          <div className="relative w-24 h-24">
            <div className="absolute inset-0 border-t-2 border-violet-500 rounded-full animate-spin" />
            <div className="absolute inset-2 border-r-2 border-cyan-500 rounded-full animate-spin reverse-spin" />
            <div className="absolute inset-4 border-b-2 border-purple-500 rounded-full animate-spin duration-300" />
          </div>
          <p className="text-xs font-mono text-violet-300 animate-pulse">PROCESSING NEURAL PATHWAYS...</p>
        </div>
      )}

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 scrollbar-hide"
      >
        {llmResponse ? (
          <div className="prose prose-invert prose-sm max-w-none">
            <p className="text-skin-base leading-relaxed whitespace-pre-wrap font-light tracking-wide text-base">
              {llmResponse}
              {isInferencing && <span className="inline-block w-2 h-5 ml-1 bg-violet-500 animate-pulse align-middle" />}
            </p>
          </div>
        ) : (
          !isInferencing && (
            <div className="flex flex-col items-center justify-center h-full text-center opacity-20">
              <svg className="w-16 h-16 text-slate-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
              <p className="text-sm font-mono text-slate-500">AWAITING INPUT DATA</p>
            </div>
          )
        )}
      </div>

      {/* Decorative Cyber Lines */}
      <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-violet-500/20 to-transparent" />
    </div>
  );
}
