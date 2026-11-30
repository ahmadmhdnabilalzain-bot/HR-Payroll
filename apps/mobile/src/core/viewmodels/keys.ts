export const VIEWMODEL_KEYS = [
  "today.clockIn", "today.clockOut",
  "today.breakStart", "today.breakEnd",
  "today.phase.notIn", "today.phase.working",
  "today.phase.onBreak", "today.phase.done",
  "status.pending", "status.approved", "status.rejected",
  "status.paid", "status.held",
  "status.valid", "status.expiring", "status.expired",
  "status.overdue", "status.dueToday", "status.onTime",
  "status.present", "status.leave", "status.absent",
  "status.noRecord",
  "home.tile.today", "home.tile.leave", "home.tile.payslips",
  "home.tile.requests", "home.tile.announcements",
  "home.tile.messages", "home.tile.tasks", "home.tile.sign",
  "home.tile.papers", "home.tile.approvals", "home.tile.away",
  "home.tile.team", "home.tile.waiting", "home.tile.expiries",
  "leave.available", "leave.pending", "leave.taken",
  "days.expired", "days.today", "days.one", "days.many",
] as const;

export type ViewKey = typeof VIEWMODEL_KEYS[number];

/** An i18n key plus the values to put into its text. */
export interface KeyText {
  key: ViewKey;
  params: Record<string, string | number>;
}

export const keyText = (
  key: ViewKey,
  params: Record<string, string | number> = {},
): KeyText => ({ key, params });
