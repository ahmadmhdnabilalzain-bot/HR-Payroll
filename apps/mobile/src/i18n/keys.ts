import type { ApprovalView, ClockKind, ClockPhase, JobId,
  RoleId } from "../core/views";
import type { MessageKey } from "./en";

export const jobKey = (id: JobId): MessageKey => `home.tile.${id}`;
export const roleKey = (r: RoleId): MessageKey => `role.${r}`;

export const phaseKey = (p: ClockPhase): MessageKey => {
  switch (p) {
    case "not-in": return "today.phase.notIn";
    case "working": return "today.phase.working";
    case "on-break": return "today.phase.onBreak";
    case "done": return "today.phase.done";
  }
};

export const clockKey = (k: ClockKind): MessageKey => {
  switch (k) {
    case "in": return "today.clockIn";
    case "break-start": return "today.breakStart";
    case "break-end": return "today.breakEnd";
    case "out": return "today.clockOut";
  }
};

export const clockWorkingKey = (k: ClockKind): MessageKey => {
  switch (k) {
    case "in": return "today.clockingIn";
    case "break-start": return "today.startingBreak";
    case "break-end": return "today.endingBreak";
    case "out": return "today.clockingOut";
  }
};

export const approvalKindKey = (k: ApprovalView["kind"]): MessageKey =>
  k === "pay-run" ? "approvals.payRun" : `approvals.${k}`;
