import { useEffect, useRef, useState } from "react";
import { useTranscript } from "../hooks/useTranscript";

import { useSegment } from "../hooks/useSegment";
import { useAppStore } from "../stores/appStore";

export function LiveTranscript() {
  const { liveTranscript, partialText, clearTranscript } = useTranscript();
  const { sendToLlm } = useSegment();
  const { settings } = useAppStore(); // To check theme for styling

  const [isMinimized, setIsMinimized] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Selection Menu State (Floating Portal)
  const [selectionMenu, setSelectionMenu] = useState<{ x: number; y: number; text: string; show: boolean } | null>(null);

  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      const text = selection?.toString().trim();

      if (text && text.length > 0 && selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();

        // Check if selection is inside our container (optional, but good for safety)
        if (scrollRef.current && scrollRef.current.contains(selection.anchorNode)) {
          setSelectionMenu({
            x: rect.left + rect.width / 2,
            y: rect.top,
            text: text,
            show: true
          });
          return;
        }
      }

      // Hide if no text or outside
      setSelectionMenu(prev => prev?.show ? { ...prev, show: false } : null);
    };

    // Use document-level selection change for real-time updates
    document.addEventListener("selectionchange", handleSelectionChange);

    // Also hide on scroll to prevent floating glitches
    const handleScroll = () => {
      if (selectionMenu?.show) setSelectionMenu(prev => prev ? { ...prev, show: false } : null);
    };
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [selectionMenu?.show]);

  const handleUplinkSelection = () => {
    if (selectionMenu?.text) {
      sendToLlm(selectionMenu.text);
      // Clear selection after sending
      window.getSelection()?.removeAllRanges();
      setSelectionMenu(null);
    }
  };

  // Auto-scroll to bottom when new content arrives
  // Auto-scroll to bottom when new content arrives, UNLESS user is selecting or scrolled up
  useEffect(() => {
    if (scrollRef.current && !isMinimized) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100; // 100px tolerance
      const hasSelection = window.getSelection()?.toString().trim().length ?? 0 > 0;

      // Only auto-scroll if user was already at bottom AND isn't actively selecting text
      if (isNearBottom && !hasSelection) {
        scrollRef.current.scrollTop = scrollHeight;
      }
    }
  }, [liveTranscript, partialText, isMinimized]);

  const hasContent = liveTranscript || partialText;

  // Visual Deduplication: Strip overlap between the end of liveTranscript and the start of partialText
  let cleanPartial = partialText;
  if (liveTranscript && partialText) {
    const lastChunk = liveTranscript.slice(-50).trim().toLowerCase().replace(/[^\w\s]/g, '');
    const partialNormalized = partialText.trim().toLowerCase().replace(/[^\w\s]/g, '');

    if (lastChunk && partialNormalized) {
      // Find overlap
      let overlapLen = 0;
      const minLen = Math.min(lastChunk.length, partialNormalized.length);

      for (let i = minLen; i > 0; i--) {
        if (lastChunk.endsWith(partialNormalized.slice(0, i))) {
          overlapLen = i;
          break;
        }
      }

      if (overlapLen > 3) {
        // Safer: Check raw string suffix directly first.
        const rawLast50 = liveTranscript.slice(-50).trim();
        for (let i = Math.min(rawLast50.length, partialText.length); i > 0; i--) {
          if (rawLast50.endsWith(partialText.slice(0, i))) {
            cleanPartial = partialText.slice(i);
            break;
          }
        }

        // Extending to Case Insensitive Suffix Check if raw failed but normalized matched
        const rawLast50Lower = rawLast50.toLowerCase();
        const partialLower = partialText.toLowerCase();

        for (let i = Math.min(rawLast50Lower.length, partialLower.length); i > 0; i--) {
          if (rawLast50Lower.endsWith(partialLower.slice(0, i))) {
            cleanPartial = partialText.slice(i);
            break;
          }
        }
      }
    }
  }

  return (
    <div
      className={`
        flex flex-col relative transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]
        ${isMinimized ? "flex-[0_0_auto] h-14" : "flex-1 min-h-0"}
      `}
    >
      <div className="absolute top-0 left-0 right-0 h-12 bg-gradient-to-b from-void-900 to-transparent z-10 pointer-events-none" />

      <div className="flex items-center justify-between px-4 py-3 z-20 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className={`
              p-1 rounded-lg transition-all duration-300 hover:bg-white/5 group border border-transparent hover:border-white/10
              ${isMinimized ? "bg-white/5 text-cyan-400" : "text-slate-500"}
            `}
            title={isMinimized ? "Expand Stream" : "Minimize Stream"}
          >
            <svg
              className={`w-4 h-4 transition-transform duration-500 ${isMinimized ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <h2 className={`
            text-xs font-bold uppercase tracking-widest transition-colors duration-300
            ${isMinimized ? "text-cyan-400" : "text-slate-500"}
          `}>
            {isMinimized ? "Stream Hushed" : "Live Connection"}
          </h2>
        </div>

        {liveTranscript && !isMinimized && (
          <button
            onClick={clearTranscript}
            className="text-[10px] uppercase tracking-wider text-slate-600 hover:text-cyan-400 transition-colors animate-in fade-in duration-300"
          >
            Clear Buffer
          </button>
        )}
      </div>

      <div
        ref={scrollRef}
        className={`
          flex-1 overflow-y-auto px-4 pb-4 mask-gradient-to-t scroll-smooth scrollbar-hide
          transition-all duration-500 delay-75
          ${isMinimized ? "opacity-0 translate-y-4 scale-95 pointer-events-none" : "opacity-100 translate-y-0 scale-100"}
        `}
      >
        {hasContent ? (
          <div className="flex flex-col justify-end min-h-full">
            <p className="text-lg md:text-xl font-light text-skin-base leading-relaxed whitespace-pre-wrap tracking-wide">
              <span className="opacity-70">{liveTranscript}</span>
              {cleanPartial && (
                <span className="text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)] transition-all duration-100">
                  {liveTranscript ? " " : ""}{cleanPartial}
                </span>
              )}
              {/* Type cursor */}
              <span className="inline-block w-2 h-5 ml-1 bg-cyan-500 animate-pulse align-middle opacity-50" />
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full opacity-30 space-y-4">
            <div className="w-16 h-16 rounded-full border border-slate-700 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full border border-slate-600 animate-ping opacity-20" />
            </div>
            <p className="text-sm text-slate-500 tracking-widest uppercase">Listening for signal...</p>
          </div>
        )}
      </div>

      {/* Bottom fade for smoother exit if content flows under other elements */}
      <div className={`
        absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-void-900/10 to-transparent pointer-events-none transition-opacity duration-300
        ${isMinimized ? "opacity-0" : "opacity-100"}
      `} />

      {/* Floating Selection Toolbar (Neuro-Glass Portal) */}
      {selectionMenu && selectionMenu.show && (
        <div
          style={{
            top: selectionMenu.y - 60, // Float higher for cleaner separation
            left: selectionMenu.x,
            transform: 'translateX(-50%)'
          }}
          className="fixed z-[100] animate-in fade-in slide-in-from-bottom-2 zoom-in-95 duration-300 ease-out"
        >
          <button
            onClick={handleUplinkSelection}
            className={`
              relative group flex items-center gap-3 px-5 py-2 rounded-full backdrop-blur-3xl transition-all duration-500
              ${settings.theme === 'light'
                ? "bg-amber-100/80 border border-white/60 text-amber-900 shadow-[0_8px_30px_rgba(251,191,36,0.25)] hover:shadow-[0_10px_40px_rgba(251,191,36,0.4)]"
                : settings.theme === 'glass'
                  ? "bg-white/30 border border-white/50 text-fuchsia-900 shadow-[0_8px_32px_rgba(232,121,249,0.25)] hover:shadow-[0_10px_40px_rgba(232,121,249,0.35)] hover:bg-white/40"
                  : "bg-black/60 border border-cyan-500/40 text-cyan-50 shadow-[0_0_30px_rgba(6,182,212,0.2)] hover:shadow-[0_0_50px_rgba(6,182,212,0.4)] hover:border-cyan-400/60"}
            `}
          >
            {/* Shimmer Effect */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

            {/* Icon Container */}
            <div className={`
              flex items-center justify-center w-5 h-5 rounded-full transition-transform group-hover:rotate-12 duration-300
              ${settings.theme === 'light' ? "bg-amber-500 text-white" : settings.theme === 'glass' ? "bg-fuchsia-500 text-white" : "bg-cyan-500 text-black"}
            `}>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
            </div>

            <span className="text-[10px] font-black tracking-[0.2em] uppercase">PROCESS</span>
          </button>

          {/* Connecting Line (Optional Aesthetic Anchor) */}
          <div className={`
            absolute left-1/2 -translate-x-1/2 top-full h-4 w-[1px] bg-gradient-to-b from-current to-transparent opacity-0 group-hover:opacity-50 transition-opacity duration-300
            ${settings.theme === 'light' ? "text-amber-500" : settings.theme === 'glass' ? "text-fuchsia-500" : "text-cyan-500"}
          `} />
        </div>
      )}
    </div>
  );
}
