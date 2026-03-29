export type StudioTemplateId =
  | "audio_overview"
  | "video_overview"
  | "mind_map"
  | "reports"
  | "flashcards"
  | "quiz"
  | "infographic"
  | "slide_deck"
  | "data_table"
  | "summary"
  | "action_items"
  | "follow_up_email"
  | "key_decisions"
  | "risks";

export interface StudioTemplate {
  id: StudioTemplateId;
  label: string;
  description: string;
  prompt: string;
  accent: "violet" | "cyan" | "amber" | "slate";
}

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: "audio_overview",
    label: "Audio Overview",
    description: "A crisp spoken-style recap.",
    prompt:
      "Create a concise audio-overview script (60–90 seconds) of this segment:\n\n{segment}\n\nReturn only the script.",
    accent: "violet",
  },
  {
    id: "video_overview",
    label: "Video Overview",
    description: "Short narration + on-screen beats.",
    prompt:
      "Create a 45–75 second video overview outline for this segment. Include: Hook, 3–5 beats, closing CTA.\n\n{segment}",
    accent: "violet",
  },
  {
    id: "mind_map",
    label: "Mind Map",
    description: "Hierarchy of topics and links.",
    prompt:
      "Turn this segment into a mind map in Markdown. Use nested bullets, clear labels, and keep it compact.\n\n{segment}",
    accent: "cyan",
  },
  {
    id: "reports",
    label: "Reports",
    description: "Structured summary with sections.",
    prompt:
      "Write a structured report of this segment with headings: Context, Key Points, Decisions, Risks, Next Steps.\n\n{segment}",
    accent: "slate",
  },
  {
    id: "flashcards",
    label: "Flashcards",
    description: "Q/A cards for retention.",
    prompt:
      "Create 8 flashcards from this segment. Format as:\nQ: ...\nA: ...\n\n{segment}",
    accent: "amber",
  },
  {
    id: "quiz",
    label: "Quiz",
    description: "Check understanding quickly.",
    prompt:
      "Create a 6-question quiz (mixed: 3 multiple-choice, 3 short answer) from this segment. Provide answers.\n\n{segment}",
    accent: "amber",
  },
  {
    id: "infographic",
    label: "Infographic",
    description: "Layout-ready content blocks.",
    prompt:
      "Design an infographic content plan for this segment: Title, 4–6 stats/points, 1 quote, 1 takeaway.\n\n{segment}",
    accent: "cyan",
  },
  {
    id: "slide_deck",
    label: "Slide Deck",
    description: "Slide titles + bullets.",
    prompt:
      "Create a 7-slide deck outline from this segment. Provide slide titles and 3 bullets each.\n\n{segment}",
    accent: "violet",
  },
  {
    id: "data_table",
    label: "Data Table",
    description: "Extract entities into a table.",
    prompt:
      "Extract key entities from this segment into a Markdown table with columns: Item, Type, Owner, Due, Notes. Use best-effort.\n\n{segment}",
    accent: "slate",
  },
  {
    id: "summary",
    label: "Meeting Summary",
    description: "VAANI: clean recap and themes.",
    prompt:
      "Summarize this segment in 6–10 bullets. Fix transcription errors silently.\n\n{segment}",
    accent: "cyan",
  },
  {
    id: "action_items",
    label: "Action Items",
    description: "VAANI: owners and deadlines.",
    prompt:
      "Extract action items from this segment. Format as a table with: Action, Owner, Due, Confidence.\n\n{segment}",
    accent: "amber",
  },
  {
    id: "follow_up_email",
    label: "Follow‑Up Email",
    description: "VAANI: send-ready email.",
    prompt:
      "Draft a concise follow-up email based on this segment. Include decisions, action items, and open questions.\n\n{segment}",
    accent: "violet",
  },
  {
    id: "key_decisions",
    label: "Key Decisions",
    description: "VAANI: what was decided.",
    prompt:
      "List key decisions from this segment. For each: Decision, Rationale, Owner, Next step.\n\n{segment}",
    accent: "slate",
  },
  {
    id: "risks",
    label: "Risks",
    description: "VAANI: blockers and mitigations.",
    prompt:
      "Identify risks/blockers in this segment. For each: Risk, Impact, Likelihood, Mitigation.\n\n{segment}",
    accent: "slate",
  },
];

