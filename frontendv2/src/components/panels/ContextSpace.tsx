import { useEffect, useMemo, useRef, useState } from "react";
import { useVaaniStore, type ContextItem, type ContextKind } from "../../store/vaaniStore";
import {
  addContextToVaultFromFile,
  addContextToVaultFromText,
  applyContextPack,
  clearSessionContexts,
  deleteContextFromVault,
  renameContextInVault,
  syncSessionContextToBackend,
  toggleContextForSession,
} from "../../lib/actions";
import { estimateTokensFromChars } from "../../lib/context";

function kindLabel(kind: ContextKind) {
  switch (kind) {
    case "pdf":
      return "PDF";
    case "crm":
      return "CRM";
    case "email":
      return "Email";
    case "note":
      return "Note";
    default:
      return "Text";
  }
}

function kindTone(kind: ContextKind) {
  switch (kind) {
    case "pdf":
      return "border-violet-500/25 bg-violet-500/10 text-violet-200";
    case "crm":
      return "border-cyan-500/25 bg-cyan-500/10 text-cyan-100";
    case "email":
      return "border-amber-500/25 bg-amber-500/10 text-amber-100";
    case "note":
      return "border-white/10 bg-white/5 text-white/70";
    default:
      return "border-white/10 bg-white/5 text-white/70";
  }
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleDateString([], { month: "short", day: "2-digit" });
}

export default function ContextSpace() {
  const {
    contexts,
    activeContextIds,
    contextPacks,
  } = useVaaniStore((s) => ({
    contexts: s.contexts,
    activeContextIds: s.activeContextIds,
    contextPacks: s.contextPacks,
  }));

  const fileRef = useRef<HTMLInputElement>(null);
  const pasteRef = useRef<HTMLTextAreaElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const [search, setSearch] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteTitle, setPasteTitle] = useState("pasted-context.txt");
  const [pasteText, setPasteText] = useState("");

  const [preview, setPreview] = useState<ContextItem | null>(null);
  const [previewTitle, setPreviewTitle] = useState("");

  const [packOpen, setPackOpen] = useState(false);
  const [packTitle, setPackTitle] = useState("");

  const activeContexts = useMemo(() => {
    const set = new Set(activeContextIds);
    return contexts.filter((c) => set.has(c.id));
  }, [contexts, activeContextIds]);

  const activeChars = useMemo(() => activeContexts.reduce((sum, c) => sum + c.content.length, 0), [activeContexts]);
  const activeTokens = useMemo(() => estimateTokensFromChars(activeChars), [activeChars]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contexts;
    return contexts.filter((c) => c.title.toLowerCase().includes(q) || c.tags.some((t) => t.toLowerCase().includes(q)));
  }, [contexts, search]);

  const sorted = useMemo(() => {
    const active = new Set(activeContextIds);
    return [...filtered].sort((a, b) => {
      const aOn = active.has(a.id);
      const bOn = active.has(b.id);
      if (aOn !== bOn) return aOn ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
  }, [filtered, activeContextIds]);

  useEffect(() => {
    if (!pasteOpen) return;
    setTimeout(() => pasteRef.current?.focus(), 0);
  }, [pasteOpen]);

  useEffect(() => {
    // Keep backend session context synced with active selection.
    // (If you prefer explicit syncing only on user actions, remove this effect.)
    syncSessionContextToBackend().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeContextIds, contexts]);

  useEffect(() => {
    if (!preview) return;
    setPreviewTitle(preview.title);
  }, [preview]);

  const onFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setIsBusy(true);
    try {
      for (const file of list.slice(0, 10)) {
        await addContextToVaultFromFile(file, { activate: true });
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div>
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.txt,.md,.rtf"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = e.target.files;
          if (!files) return;
          void onFiles(files).finally(() => {
            if (fileRef.current) fileRef.current.value = "";
          });
        }}
      />

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-[12px] font-semibold text-white/85">Context vault</div>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/60">
              {contexts.length} saved
            </span>
            <span className="rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 text-[11px] text-cyan-100">
              {activeContextIds.length} active
            </span>
          </div>
          <div className="mt-0.5 text-[12px] text-white/45">
            Select which context applies to this session. Only active context is injected into AI.
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button className="v2-button" type="button" onClick={() => fileRef.current?.click()} disabled={isBusy}>
            {isBusy ? "Adding…" : "Add"}
          </button>
          <button className="v2-button" type="button" onClick={() => setPasteOpen(true)} disabled={isBusy}>
            Paste
          </button>
          <button
            className="v2-button"
            type="button"
            onClick={() => {
              setPackTitle("");
              setPackOpen(true);
            }}
            disabled={isBusy || activeContextIds.length === 0}
            title="Save current selection as a reusable pack"
          >
            Save pack
          </button>
          <button
            className="v2-button"
            type="button"
            onClick={() => clearSessionContexts()}
            disabled={isBusy || activeContextIds.length === 0}
          >
            Clear session
          </button>
        </div>
      </div>

      {activeContextIds.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-white/45 mr-1">Active:</span>
          {activeContexts.slice(0, 8).map((c) => (
            <button
              key={c.id}
              type="button"
              className="inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-[11px] text-cyan-100 hover:bg-cyan-500/15 transition"
              onClick={() => toggleContextForSession(c.id)}
              title="Remove from session"
            >
              <span className="truncate max-w-[220px]">{c.title}</span>
              <span className="text-cyan-100/70">×</span>
            </button>
          ))}
          {activeContexts.length > 8 && (
            <span className="text-[11px] text-white/45">+{activeContexts.length - 8} more</span>
          )}

          <span className="ml-auto text-[11px] text-white/45">
            {activeChars.toLocaleString()} chars • ~{activeTokens.toLocaleString()} tokens
          </span>
        </div>
      )}

      {contextPacks.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-white/45 mr-1">Packs:</span>
          {contextPacks.slice(0, 6).map((p) => (
            <button
              key={p.id}
              type="button"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] text-white/70 hover:bg-white/[0.06] transition"
              onClick={() => applyContextPack(p.id)}
              title={`Apply "${p.title}"`}
            >
              {p.title}
            </button>
          ))}
          {contextPacks.length > 6 && <span className="text-[11px] text-white/45">+{contextPacks.length - 6}</span>}
        </div>
      )}

      <div
        className={`mt-4 rounded-2xl border border-dashed p-4 transition ${
          isDragging ? "border-cyan-500/40 bg-cyan-500/10" : "border-white/15 bg-white/[0.02]"
        }`}
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
          void onFiles(e.dataTransfer.files);
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[12px] font-semibold text-white/80">Drop PDFs, notes, or text</div>
            <div className="mt-0.5 text-[11px] text-white/45">
              Store once, reuse across meetings — then toggle what’s active per session.
            </div>
          </div>
          <div className="text-[11px] text-white/45">PDF • TXT • MD</div>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2">
          <button className="v2-button" type="button" onClick={() => fileRef.current?.click()} disabled={isBusy}>
            Upload files
          </button>
          <button className="v2-button" type="button" onClick={() => setPasteOpen(true)} disabled={isBusy}>
            Paste content
          </button>
          <button className="v2-button" type="button" disabled title="Coming soon">
            Connect integrations
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <input
          className="v2-input"
          placeholder="Search contexts (title / tags)…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="mt-3 max-h-[220px] overflow-y-auto space-y-2 pr-1">
        {sorted.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-black/20 p-4">
            <div className="text-[12px] font-semibold text-white/80">No contexts yet</div>
            <div className="mt-1 text-[12px] text-white/45 leading-relaxed">
              Add a PDF, paste a resume, import a CRM note — then activate it for this session.
            </div>
          </div>
        ) : (
          sorted.map((c) => {
            const isActive = activeContextIds.includes(c.id);
            return (
              <div
                key={c.id}
                className={`rounded-2xl border px-3 py-3 transition ${
                  isActive ? "border-cyan-500/25 bg-cyan-500/5" : "border-white/10 bg-white/[0.02]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    className="flex items-start gap-3 min-w-0 text-left"
                    onClick={() => setPreview(c)}
                  >
                    <span
                      className={`mt-1.5 h-4 w-4 rounded border grid place-items-center transition ${
                        isActive ? "border-cyan-400/60 bg-cyan-500/20" : "border-white/15 bg-white/5"
                      }`}
                      aria-hidden
                    >
                      {isActive && <span className="h-2 w-2 rounded bg-cyan-200" />}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="text-[12px] font-semibold text-white/85 truncate">{c.title}</div>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${kindTone(c.kind)}`}>
                          {kindLabel(c.kind)}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-white/45">
                        {formatTime(c.updatedAt)} • {c.content.length.toLocaleString()} chars
                      </div>
                      {c.tags.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {c.tags.slice(0, 3).map((t) => (
                            <span key={t} className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/55">
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      className="v2-button px-2 py-1.5 text-[11px]"
                      type="button"
                      onClick={() => toggleContextForSession(c.id)}
                      disabled={isBusy}
                    >
                      {isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      className="v2-button px-2 py-1.5 text-[11px]"
                      type="button"
                      onClick={() => deleteContextFromVault(c.id)}
                      disabled={isBusy}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-4">
        <div className="text-[12px] font-semibold text-white/80">Integrations (coming soon)</div>
        <div className="mt-1 text-[12px] text-white/45 leading-relaxed">
          Plug in CRM notes, email threads, and knowledge bases as context sources. The vault already supports the data model —
          we can wire connectors next.
        </div>
        <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2">
          {[
            { name: "Gmail", tone: "bg-white/5 border-white/10 text-white/65" },
            { name: "Outlook", tone: "bg-white/5 border-white/10 text-white/65" },
            { name: "HubSpot", tone: "bg-white/5 border-white/10 text-white/65" },
            { name: "Salesforce", tone: "bg-white/5 border-white/10 text-white/65" },
          ].map((x) => (
            <button key={x.name} className={`rounded-xl border px-3 py-2 text-[11px] font-semibold ${x.tone}`} type="button" disabled>
              {x.name}
            </button>
          ))}
        </div>
      </div>

      {pasteOpen && (
        <div className="fixed inset-0 z-[240] grid place-items-center p-6" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setPasteOpen(false)} />
          <div className="relative w-full max-w-[760px] v2-panel p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-white/90">Add context</div>
                <div className="mt-1 text-[12px] text-white/55">
                  Paste any background info (resume, agenda, CRM notes). Activate it for this session when needed.
                </div>
              </div>
              <button className="v2-button" type="button" onClick={() => setPasteOpen(false)}>
                Close
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3">
              <label className="text-[11px] text-white/55">
                Title
                <input className="v2-input mt-1" value={pasteTitle} onChange={(e) => setPasteTitle(e.target.value)} />
              </label>
              <label className="text-[11px] text-white/55">
                Content
                <textarea
                  ref={pasteRef}
                  className="v2-input mt-1 min-h-[220px] resize-y"
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste text here…"
                />
              </label>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="text-[11px] text-white/45">Stored locally on this device.</div>
              <button
                className="v2-button v2-button-primary"
                type="button"
                onClick={() => {
                  const content = pasteText.trim();
                  if (!content) return;
                  setIsBusy(true);
                  addContextToVaultFromText(pasteTitle.trim() || "pasted-context.txt", content, { activate: true })
                    .then(() => {
                      setPasteText("");
                      setPasteOpen(false);
                    })
                    .finally(() => setIsBusy(false));
                }}
                disabled={isBusy || pasteText.trim().length === 0}
              >
                Save to vault
              </button>
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-[250] grid place-items-center p-6" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setPreview(null)} />
          <div className="relative w-full max-w-[920px] v2-panel p-5 max-h-[85vh] overflow-hidden flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <input
                    className="v2-input max-w-[520px]"
                    value={previewTitle}
                    onChange={(e) => setPreviewTitle(e.target.value)}
                  />
                  <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${kindTone(preview.kind)}`}>
                    {kindLabel(preview.kind)}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-white/45">
                  {preview.content.length.toLocaleString()} chars • updated {formatTime(preview.updatedAt)}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  className="v2-button"
                  type="button"
                  onClick={() => toggleContextForSession(preview.id)}
                  disabled={isBusy}
                >
                  {activeContextIds.includes(preview.id) ? "Deactivate" : "Activate"}
                </button>
                <button
                  className="v2-button"
                  type="button"
                  onClick={() => {
                    const next = previewTitle.trim();
                    if (!next) return;
                    renameContextInVault(preview.id, next);
                    setPreview((p) => (p ? { ...p, title: next } : p));
                  }}
                >
                  Save title
                </button>
                <button
                  className="v2-button"
                  type="button"
                  onClick={() => {
                    deleteContextFromVault(preview.id);
                    setPreview(null);
                  }}
                  disabled={isBusy}
                >
                  Delete
                </button>
                <button className="v2-button" type="button" onClick={() => setPreview(null)}>
                  Close
                </button>
              </div>
            </div>

            <div className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-black/20 p-4">
              <pre className="whitespace-pre-wrap text-[12px] text-white/75 leading-relaxed font-sans">
                {preview.content}
              </pre>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="text-[11px] text-white/45">
                Tip: create a “Pack” by selecting contexts and saving your selection.
              </div>
              <button
                className="v2-button"
                type="button"
                onClick={() => navigator.clipboard.writeText(preview.content)}
              >
                Copy content
              </button>
            </div>
          </div>
        </div>
      )}

      {packOpen && (
        <div className="fixed inset-0 z-[240] grid place-items-center p-6" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setPackOpen(false)} />
          <div className="relative w-full max-w-[620px] v2-panel p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-white/90">Save pack</div>
                <div className="mt-1 text-[12px] text-white/55">
                  Packs let you re-use a curated set of contexts across meetings.
                </div>
              </div>
              <button className="v2-button" type="button" onClick={() => setPackOpen(false)}>
                Close
              </button>
            </div>

            <div className="mt-4">
              <label className="text-[11px] text-white/55">
                Pack name
                <input
                  className="v2-input mt-1"
                  value={packTitle}
                  onChange={(e) => setPackTitle(e.target.value)}
                  placeholder="e.g. ACME hiring loop / CRM + Resume"
                />
              </label>
              <div className="mt-2 text-[11px] text-white/45">
                Includes <span className="text-white/70">{activeContextIds.length}</span> active contexts.
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="text-[11px] text-white/45">You can apply packs from the Packs row.</div>
              <button
                className="v2-button v2-button-primary"
                type="button"
                disabled={packTitle.trim().length === 0}
                onClick={() => {
                  const title = packTitle.trim();
                  if (!title) return;
                  const st = useVaaniStore.getState();
                  st.createContextPack(title);
                  st.setStatus("Pack saved", "success");
                  setPackOpen(false);
                }}
              >
                Save pack
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
