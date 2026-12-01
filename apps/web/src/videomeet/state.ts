import { hireplusOn } from "../hireplus/mirror";
import type { Role } from "../demo/state";
import type { ReminderKey } from "./reminders";

/**
 * The video-meeting steps of the hiring extras: an append-only log of
 * the connector links made, the reminder schedules and the reminders
 * recorded as sent. Only HR makes these steps; every undo is its own
 * entry. A link itself is saved in the recruiting log (`interview-link`
 * or `interview-book`), so its undo is the recruiting undo.
 */
export type VideoOp =
  | { kind: "connector"; interviewId: string }
  | { kind: "remind-set"; interviewId: string }
  | { kind: "remind-sent"; interviewId: string; key: ReminderKey }
  | { kind: "undo"; of: number };

export interface VideoEntry {
  seq: number;
  op: VideoOp;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

export interface VideoSlice {
  videoLog: VideoEntry[];
  nextVideoEdit: number;
}

export type VideoAction = { type: "videomeet"; op: VideoOp; by: string;
  role: Role; on: string };

export const VIDEO_INITIAL: VideoSlice = { videoLog: [], nextVideoEdit: 1 };

/** Entries still in force: not an undo, and not taken back. */
export function liveVideo(s: Pick<VideoSlice, "videoLog">): VideoEntry[] {
  const undone = new Set(s.videoLog.flatMap((e) => e.op.kind === "undo"
    ? [e.op.of] : []));
  return s.videoLog.filter((e) => e.op.kind !== "undo" &&
    !undone.has(e.seq));
}

export function reduceVideo<S extends VideoSlice>(s: S, a: VideoAction): S {
  if (!hireplusOn("video")) return s;
  if (a.role !== "hr") return s;
  const op = a.op;
  const live = liveVideo(s);
  const scheduled = (id: string): boolean => live.some((e) =>
    e.op.kind === "remind-set" && e.op.interviewId === id);
  if (op.kind === "undo" && !live.some((e) => e.seq === op.of)) return s;
  if (op.kind === "remind-set" && scheduled(op.interviewId)) return s;
  if (op.kind === "remind-sent" && (!scheduled(op.interviewId) ||
    live.some((e) => e.op.kind === "remind-sent" &&
      e.op.interviewId === op.interviewId && e.op.key === op.key))) {
    return s;
  }
  const entry: VideoEntry = { seq: s.nextVideoEdit, op, by: a.by,
    role: a.role, on: a.on };
  return { ...s, videoLog: [...s.videoLog, entry],
    nextVideoEdit: s.nextVideoEdit + 1 };
}
