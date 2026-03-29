import { useMemo } from "react";
import { useVaaniStore } from "../store/vaaniStore";

export default function StatusToast() {
  const { statusMessage, statusType } = useVaaniStore((s) => ({
    statusMessage: s.statusMessage,
    statusType: s.statusType,
  }));

  const tone = useMemo(() => {
    if (!statusType) return "border-white/10 bg-white/5 text-white/80";
    if (statusType === "error") return "border-red-500/30 bg-red-500/10 text-red-200";
    if (statusType === "success") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-200";
    if (statusType === "warning") return "border-amber-500/30 bg-amber-500/10 text-amber-200";
    return "border-cyan-500/30 bg-cyan-500/10 text-cyan-100";
  }, [statusType]);

  if (!statusMessage) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[250] max-w-[420px]">
      <div className={`rounded-2xl border px-4 py-3 shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl ${tone}`}>
        <div className="text-[12px] font-semibold">Status</div>
        <div className="mt-0.5 text-[12px] opacity-90">{statusMessage}</div>
      </div>
    </div>
  );
}

