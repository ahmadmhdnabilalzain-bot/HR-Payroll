import { describe, expect, it } from "vitest";
import {
  CHECKLIST,
  CHECKLIST_KEYS,
  MEETING_DEFAULTS,
  MEETING_PROCESSORS,
  MEETINGS_BLOCKED_NOTE,
  MEETINGS_LAUNCH_CHECKLIST,
  MeetingSettingsBody,
  processorReady,
  type ProcessorEntry,
} from "../src/index";

const TEXTS = [
  ["art8-written-contract", "Written contract naming scope, subject, " +
    "purpose, nature, data type and data subjects (PDPL Art 8)"],
  ["art8-instructions-only",
    "Processes only on our documented instructions (Art 8)"],
  ["art8-4-erase-at-end", "Erases data at the end of processing or on " +
    "hand-back (Art 8(4))"],
  ["art9-3-breach-notice",
    "Tells us of any breach as soon as it knows (Art 9(3))"],
  ["art8-10-subprocessors", "Written contracts with its own " +
    "sub-processors, listed to us (Art 8(10))"],
  ["art20-security", "Encryption in transit and at rest, access control, " +
    "tested restore (Art 20)"],
  ["region-in-writing",
    "Data region stated in writing; UAE region where offered"],
  ["art22-23-transfer-basis",
    "If data leaves the UAE: the Art 22 or Art 23 basis recorded"],
  ["no-training", "No training or product improvement on our customers' " +
    "audio, transcripts or prompts"],
  ["retention-api", "Deletion on request with confirmation"],
  ["audit-rights", "Our right to audit or receive audit reports"],
];

const done = (e: ProcessorEntry): ProcessorEntry => ({ ...e,
  checklist: Object.fromEntries(CHECKLIST_KEYS.map((k) => [k, "done"])) as
    ProcessorEntry["checklist"] });

describe("processor register", () => {
  it("checklist keys and texts are exact and in order", () => {
    expect(CHECKLIST.map(([k, t]) => [k, t])).toEqual(TEXTS);
  });
  it("every entry is open with no evidence and is not ready", () => {
    expect(MEETING_PROCESSORS.map((p) => p.id)).toEqual([
      "livekit-self-hosted", "whisper-self-hosted",
      "azure-speech-uae-north", "aws-transcribe-me-central-1",
      "language-model-tbd"]);
    for (const p of MEETING_PROCESSORS) {
      for (const k of CHECKLIST_KEYS) {
        expect(p.checklist[k], `${p.id} ${k}`).toBe("open");
        expect(p.evidence[k], `${p.id} ${k}`).toBeNull();
      }
      expect(processorReady(p), p.id).toBe(false);
    }
  });
  it("all done but an unconfirmed region is still not ready", () => {
    const p = done(MEETING_PROCESSORS[0]!);
    expect(processorReady(p)).toBe(false);
    expect(processorReady({ ...p, regionStatus: "confirmed" })).toBe(true);
  });
  it("the launch checklist has its seven keys", () => {
    expect(MEETINGS_LAUNCH_CHECKLIST.map((c) => c.key)).toEqual(["tdra",
      "dpia", "consent-wording", "arabic-review", "processors", "asr-eval",
      "free-zones"]);
  });
});

describe("meeting settings", () => {
  it("defaults parse, have no retention and are all off", () => {
    expect(MeetingSettingsBody.safeParse(MEETING_DEFAULTS).success)
      .toBe(true);
    expect(MEETING_DEFAULTS.retentionDays).toBeNull();
    expect(MEETING_DEFAULTS.meetingsEnabled).toBe(false);
    expect(MeetingSettingsBody.safeParse({ ...MEETING_DEFAULTS,
      retentionDays: 0 }).success).toBe(false);
  });
  it("the blocked note names a launch blocker and no number", () => {
    expect(MEETINGS_BLOCKED_NOTE).toContain("launch blocker");
    expect(MEETINGS_BLOCKED_NOTE).not.toMatch(/\d/);
  });
});
