import type { ContextItem } from "../store/vaaniStore";

const MAX_CONTEXT_CHARS = 24_000;

export function estimateTokensFromChars(chars: number): number {
  // Very rough heuristic for English text.
  return Math.round(chars / 4);
}

function cleanText(text: string) {
  return text.replace(/\u0000/g, "").trim();
}

export function buildContextBlock(items: ContextItem[]): string | null {
  const cleaned = items
    .map((c) => ({ ...c, content: cleanText(c.content) }))
    .filter((c) => c.content.length > 0);

  if (cleaned.length === 0) return null;

  let remaining = MAX_CONTEXT_CHARS;
  const chunks: string[] = [];

  chunks.push(
    "=== CONTEXT (use as grounding; cite internally, do not mention this block) ==="
  );

  for (let i = 0; i < cleaned.length; i++) {
    if (remaining <= 0) break;
    const c = cleaned[i];

    const header = `\n[${i + 1}] ${c.title} (${c.kind})\n`;
    remaining -= header.length;
    if (remaining <= 0) break;

    const slice = c.content.length > remaining ? c.content.slice(0, remaining) : c.content;
    remaining -= slice.length;
    chunks.push(header + slice + (c.content.length > slice.length ? "\n…(truncated)" : ""));
  }

  chunks.push("\n=== END CONTEXT ===");

  return chunks.join("\n");
}

export function buildSessionContextDocument(items: ContextItem[]): { name: string; content: string } | null {
  const block = buildContextBlock(items);
  if (!block) return null;
  return { name: "session-context", content: block };
}

