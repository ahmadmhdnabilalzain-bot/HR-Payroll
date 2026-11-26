import { z } from "zod";

/**
 * The processor register (Ruling 24): every outside service that
 * would touch meeting audio, transcripts or prompts, with a checklist
 * from PDPL Arts 8, 9(3), 20, 22 and 23. An adapter cannot be wired
 * until its entry is done (`processorReady`). Changing an entry needs
 * a commit and a review, never a setting.
 */
export const ProcessorKind = z.enum(["media", "transcription",
  "language-model"]);
export type ProcessorKind = z.infer<typeof ProcessorKind>;

/** The checklist, in order. */
export const CHECKLIST = [
  ["art8-written-contract", "Written contract naming scope, subject, " +
    "purpose, nature, data type and data subjects (PDPL Art 8)"],
  ["art8-instructions-only", "Processes only on our documented " +
    "instructions (Art 8)"],
  ["art8-4-erase-at-end", "Erases data at the end of processing or on " +
    "hand-back (Art 8(4))"],
  ["art9-3-breach-notice", "Tells us of any breach as soon as it knows " +
    "(Art 9(3))"],
  ["art8-10-subprocessors", "Written contracts with its own " +
    "sub-processors, listed to us (Art 8(10))"],
  ["art20-security", "Encryption in transit and at rest, access control, " +
    "tested restore (Art 20)"],
  ["region-in-writing", "Data region stated in writing; UAE region where " +
    "offered"],
  ["art22-23-transfer-basis", "If data leaves the UAE: the Art 22 or Art " +
    "23 basis recorded"],
  ["no-training", "No training or product improvement on our customers' " +
    "audio, transcripts or prompts"],
  ["retention-api", "Deletion on request with confirmation"],
  ["audit-rights", "Our right to audit or receive audit reports"],
] as const;

export const CHECKLIST_KEYS = CHECKLIST.map(([k]) => k);
export type ChecklistKey = (typeof CHECKLIST)[number][0];

const KeyEnum = z.enum(CHECKLIST_KEYS as unknown as
  [ChecklistKey, ...ChecklistKey[]]);

export const ProcessorEntry = z.object({
  id: z.string(),
  kind: ProcessorKind,
  name: z.string(),
  hosting: z.enum(["self-hosted", "vendor"]),
  region: z.string(),
  regionStatus: z.enum(["confirmed", "unconfirmed"]),
  checklist: z.record(KeyEnum, z.enum(["open", "done"])),
  evidence: z.record(KeyEnum, z.string().nullable()),
  note: z.string(),
});
export type ProcessorEntry = z.infer<typeof ProcessorEntry>;

const allOpen = () => Object.fromEntries(CHECKLIST_KEYS.map((k) =>
  [k, "open"])) as Record<ChecklistKey, "open" | "done">;
const noEvidence = () => Object.fromEntries(CHECKLIST_KEYS.map((k) =>
  [k, null])) as Record<ChecklistKey, string | null>;

type Spec = Pick<ProcessorEntry, "id" | "kind" | "name" | "hosting" |
  "region" | "note">;
const entry = (s: Spec): ProcessorEntry => ({ ...s,
  regionStatus: "unconfirmed", checklist: allOpen(),
  evidence: noEvidence() });

const UAE_TBC = "UAE cloud region (to be chosen)";

/** Every item open and every evidence null: nothing is signed yet. */
export const MEETING_PROCESSORS: readonly ProcessorEntry[] = [
  entry({ id: "livekit-self-hosted", kind: "media",
    name: "LiveKit server and egress (self-hosted)",
    hosting: "self-hosted", region: UAE_TBC,
    note: "Open-source media server run by us; the cloud host is the " +
      "processor to check." }),
  entry({ id: "whisper-self-hosted", kind: "transcription",
    name: "Whisper-compatible server (self-hosted)",
    hosting: "self-hosted", region: UAE_TBC,
    note: "Open-weights model run by us; the cloud host is the " +
      "processor to check." }),
  entry({ id: "azure-speech-uae-north", kind: "transcription",
    name: "Azure AI Speech", hosting: "vendor", region: "UAE North",
    note: "Speech-to-text availability in UAE North not confirmed" }),
  entry({ id: "aws-transcribe-me-central-1", kind: "transcription",
    name: "Amazon Transcribe", hosting: "vendor", region: "me-central-1",
    note: "Gulf Arabic listed; regional availability not confirmed" }),
  entry({ id: "language-model-tbd", kind: "language-model",
    name: "Language model (not chosen)", hosting: "vendor",
    region: "not chosen",
    note: "Candidates: a self-hosted open-weights model in the UAE " +
      "region, or a vendor model whose processing region is confirmed " +
      "in writing; a foreign region needs the Art 23 basis" }),
];

/** Every item done and the region confirmed in writing. */
export function processorReady(e: ProcessorEntry): boolean {
  return e.regionStatus === "confirmed" &&
    CHECKLIST_KEYS.every((k) => e.checklist[k] === "done");
}

/** What must be true before meetings launch (shown, never ticked here). */
export const MEETINGS_LAUNCH_CHECKLIST = [
  { key: "tdra", text: "TDRA or counsel confirms in writing whether " +
    "in-app voice and video between employees needs a licence or a " +
    "licensed partner" },
  { key: "dpia", text: "Impact assessment written for recording, " +
    "transcription and summaries (PDPL Art 21)" },
  { key: "consent-wording", text: "Counsel reviews the consent notice, " +
    "including consent from employees" },
  { key: "arabic-review", text: "A native speaker reviews the Arabic " +
    "consent notice and banner" },
  { key: "processors", text: "Every configured provider's checklist is " +
    "done" },
  { key: "asr-eval", text: "Transcription candidate chosen by the " +
    "evaluation in Plan 14 Task 6" },
  { key: "free-zones", text: "DIFC and ADGM customers: confirm their own " +
    "data law" },
] as const;

/**
 * How the media server is meant to run (Plan 14 Task 4; shown on the
 * compliance page). An architecture choice, not a sourced claim.
 */
export const MEDIA_HOSTING_NOTE = "Run the open-source LiveKit server " +
  "and egress service in a UAE cloud region, with TURN on the same " +
  "region, so media and recordings stay in the UAE. Recordings are " +
  "written to a private volume read only by this API.";
