import { useEffect, useRef, useState } from "react";
import { useVaaniStore } from "../store/vaaniStore";

type TopBarProps = {
  title: string;
  onRename: (next: string) => void;
};

export default function TopBar({ title, onRename }: TopBarProps) {
  const { isAsrConnected, isAudioCapturing, settings, statusMessage, statusType } = useVaaniStore((s) => ({
    isAsrConnected: s.isAsrConnected,
    isAudioCapturing: s.isAudioCapturing,
    settings: s.settings,
    statusMessage: s.statusMessage,
    statusType: s.statusType,
  }));

  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [isEditing]);

  const modeLabel = settings.app_mode === "local" ? "Local Neural" : settings.app_mode === "cloud" ? "Cloud Uplink" : "Choose mode";
  const modeTone =
    settings.app_mode === "local"
      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
      : settings.app_mode === "cloud"
        ? "border-cyan-500/25 bg-cyan-500/10 text-cyan-100"
        : "border-white/10 bg-white/5 text-white/70";

  const statusTone =
    statusType === "error"
      ? "border-red-500/30 bg-red-500/10 text-red-200"
      : statusType === "success"
        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
        : statusType === "warning"
          ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
          : "border-white/10 bg-white/5 text-white/75";

  return (
    <header className="v2-panel px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-9 w-9 rounded-xl border border-white/10 bg-white/5 grid place-items-center shadow-[0_10px_40px_rgba(0,0,0,0.35)]">
          <div className="h-4 w-4 rounded-full border border-white/20 grid place-items-center">
            <div className="h-1.5 w-1.5 rounded-full bg-white/70" />
          </div>
        </div>

        <div className="min-w-0">
          {!isEditing ? (
            <button
              className="text-left max-w-[460px] truncate text-[15px] font-semibold tracking-tight hover:text-white transition"
              onClick={() => setIsEditing(true)}
              title="Rename notebook"
            >
              {title}
            </button>
          ) : (
            <input
              ref={inputRef}
              className="v2-input max-w-[460px]"
              defaultValue={title}
              onBlur={(e) => {
                onRename(e.target.value);
                setIsEditing(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const next = (e.target as HTMLInputElement).value;
                  onRename(next);
                  setIsEditing(false);
                }
                if (e.key === "Escape") setIsEditing(false);
              }}
            />
          )}
          <div className="mt-0.5 text-[11px] text-white/45">
            Live transcription • segments • AI studio
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className={`hidden md:inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold ${modeTone}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
          {modeLabel}
        </span>

        <div className="hidden lg:flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
          <div className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${isAudioCapturing ? "bg-emerald-400" : "bg-white/25"}`} />
            <span className="text-[11px] text-white/60">Audio</span>
          </div>
          <div className="h-3 w-px bg-white/10" />
          <div className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${isAsrConnected ? "bg-emerald-400" : "bg-white/25"}`} />
            <span className="text-[11px] text-white/60">ASR</span>
          </div>
        </div>

        {statusMessage && (
          <div className={`hidden xl:inline-flex max-w-[320px] truncate items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold ${statusTone}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
            {statusMessage}
          </div>
        )}

        <button className="v2-button v2-button-primary" type="button">
          <span className="text-[12px] font-bold tracking-tight">Create note</span>
        </button>
        <button className="v2-button" type="button">
          <span className="text-[12px] font-semibold text-white/75">Analytics</span>
        </button>
        <button className="v2-button" type="button">
          <span className="text-[12px] font-semibold text-white/75">Share</span>
        </button>
        <button className="v2-button" type="button">
          <span className="text-[12px] font-semibold text-white/75">Settings</span>
        </button>
      </div>
    </header>
  );
}
