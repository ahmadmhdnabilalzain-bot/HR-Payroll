import { z } from "zod";
import { Id, IsoDate, listOf, text, Timestamp } from "./primitives";

/**
 * Warnings from attendance (LEDGER 24ce) and the day-justification
 * store (24bl). A rule only suggests; HR books, signs off or declines.
 * Sanctions (deduction, suspension, dismissal) are RECORDED outcomes:
 * no amount of money is held and no schema here claims a step is
 * lawful. A number the repo cannot confirm is "asked for": HR enters
 * it, the record keeps who and when, and the case shows Not computed
 * with the reason.
 */
export const WarningRuleKind = z.enum(["late", "absence", "short"]);
export type WarningRuleKind = z.infer<typeof WarningRuleKind>;

/** `manual`: a case HR opens by hand, with dates HR names. */
export const WarningCaseRule = z.enum(["late", "absence", "short",
  "manual"]);
export type WarningCaseRule = z.infer<typeof WarningCaseRule>;

/** Decree-Law 33/2021 Art 39(1)(a) and (b). */
export const WarningRung = z.enum(["caution", "warning"]);
export type WarningRung = z.infer<typeof WarningRung>;

export const WarningCaseStatus = z.enum(["declined", "booked", "issued",
  "revoked"]);
export type WarningCaseStatus = z.infer<typeof WarningCaseStatus>;

export const WarningSanctionKind = z.enum(["deduction", "suspension",
  "dismissal"]);
export type WarningSanctionKind = z.infer<typeof WarningSanctionKind>;

export const WarningRule = z.object({
  id: WarningRuleKind,
  enabled: z.boolean(),
  threshold: z.number().int().min(1).max(60),
  windowDays: z.number().int().min(1).max(365),
});
export type WarningRule = z.infer<typeof WarningRule>;

export const WarningTemplate = z.object({
  en: text(1, 8000),
  ar: text(1, 8000),
});
export type WarningTemplate = z.infer<typeof WarningTemplate>;

/** What HR entered for the deduction cap; both null means asked for. */
export const DeductionCap = z.object({
  capDays: z.number().int().min(1).max(31).nullable(),
  capPercent: z.number().min(0.01).max(100).nullable(),
});
export type DeductionCap = z.infer<typeof DeductionCap>;

const Templates = z.object({
  caution: WarningTemplate.nullable(),
  warning: WarningTemplate.nullable(),
});

const SettingsBody = {
  rules: z.array(WarningRule).length(3),
  ladder: z.array(WarningRung).min(1).max(5),
  ladderDays: z.number().int().min(1).max(3650),
  standardMinutes: z.number().int().min(60).max(1440),
  discoverDays: z.number().int().min(1).max(365),
  imposeDays: z.number().int().min(1).max(365),
  templates: Templates,
};

/** One rule per kind, each kind once. */
const onePerKind = (r: readonly { id: string }[]): boolean =>
  new Set(r.map((x) => x.id)).size === r.length;

export const WarningSettingsPut = z.object({
  ...SettingsBody,
  /** The version read; a stale one is refused. */
  expectedVersion: z.number().int().min(0),
  /** Omitted: the entered cap stays as it is. */
  deductionCap: DeductionCap.optional(),
}).refine((b) => onePerKind(b.rules), { message: "one rule per kind",
  path: ["rules"] });
export type WarningSettingsPut = z.infer<typeof WarningSettingsPut>;

export const WarningSettings = z.object({
  ...SettingsBody,
  /** 0: nothing saved yet, the prepared example values are shown. */
  version: z.number().int().min(0),
  updatedBy: Id.nullable(),
  updatedAt: Timestamp.nullable(),
  deduction: z.object({
    /** asked-for until HR enters a cap; then entered. */
    status: z.enum(["asked-for", "entered"]),
    cap: DeductionCap,
    version: z.number().int().min(0),
    enteredBy: Id.nullable(),
    enteredAt: Timestamp.nullable(),
  }),
  /** The one maximum quoted from the law in the repo. */
  suspension: z.object({
    maxDays: z.number().int(),
    source: z.string(),
  }),
});
export type WarningSettings = z.infer<typeof WarningSettings>;

export const WarningFact = z.object({
  date: IsoDate,
  minutes: z.number().int().min(0),
});

export const WarningSuggestion = z.object({
  employeeId: Id,
  ruleId: WarningRuleKind,
  facts: z.array(WarningFact),
  threshold: z.number().int(),
  windowDays: z.number().int(),
  rung: WarningRung,
  nextRung: WarningRung.nullable(),
  ladderEnded: z.boolean(),
  lastDate: IsoDate,
  /** Days left on the 30-day clock; shown, never held. */
  discoverLeft: z.number().int(),
});
export type WarningSuggestion = z.infer<typeof WarningSuggestion>;
export const WarningSuggestionList = listOf(WarningSuggestion);

export const WarningSuggestionQuery = z.object({
  employeeId: Id.optional(),
});

export const WarningCaseCreate = z.object({
  employeeId: Id,
  ruleId: WarningCaseRule,
  decision: z.enum(["book", "decline"]),
  /** manual only: the dates HR names. */
  evidence: z.array(IsoDate).min(1).max(60).optional(),
  /** Required to decline. */
  reason: text(1, 2000).optional(),
}).refine((b) => (b.ruleId === "manual") === (b.evidence !== undefined),
{ message: "evidence is for manual cases only", path: ["evidence"] })
  .refine((b) => b.decision === "book" || (b.reason !== undefined &&
    b.ruleId !== "manual"), { message: "a decline needs a reason and " +
    "a rule", path: ["reason"] });
export type WarningCaseCreate = z.infer<typeof WarningCaseCreate>;

export const WarningStatementInput = z.object({
  text: text(1, 4000),
  /** HR wrote it down for the person. */
  forPerson: z.boolean().optional(),
});
export type WarningStatementInput = z.infer<typeof WarningStatementInput>;

export const WarningLetterEdit = z.object({
  en: text(1, 8000),
  ar: text(1, 8000),
});
export type WarningLetterEdit = z.infer<typeof WarningLetterEdit>;

export const WarningTextInput = z.object({ text: text(1, 4000) });
export type WarningTextInput = z.infer<typeof WarningTextInput>;

export const WarningRevokeInput = z.object({ reason: text(1, 2000) });
export type WarningRevokeInput = z.infer<typeof WarningRevokeInput>;

export const WarningSanctionInput = z.object({
  kind: WarningSanctionKind,
  /** Wage days to deduct, or days of suspension; none for dismissal. */
  days: z.number().int().min(1).max(366).optional(),
  note: text(1, 1000).optional(),
});
export type WarningSanctionInput = z.infer<typeof WarningSanctionInput>;

export const WarningSanctionReason = z.enum([
  "deduction-cap-asked-for", "deduction-amount-open",
  "suspension-pay-open", "dismissal-through-exit", "days-required",
  "above-quoted-maximum", "above-entered-cap"]);

export const WarningSanction = z.object({
  kind: WarningSanctionKind,
  days: z.number().int().nullable(),
  note: z.string().nullable(),
  check: z.object({
    status: z.enum(["checked", "not-computed", "not-applicable"]),
    over: z.boolean(),
    limitDays: z.number().int().nullable(),
    limitSource: z.enum(["quoted-law", "entered-by-hr"]).nullable(),
    limitSourceText: z.string().nullable(),
    reason: WarningSanctionReason.nullable(),
    /** Never a figure: the money is not worked out. */
    amount: z.object({ status: z.literal("not-computed"),
      reason: WarningSanctionReason }),
  }),
  enteredBy: Id,
  enteredAt: Timestamp,
});
export type WarningSanction = z.infer<typeof WarningSanction>;

const Note = z.object({ text: z.string(), on: IsoDate, by: Id });
export const WarningEvent = z.object({
  kind: z.enum(["booked", "declined", "statement", "letter", "sanction",
    "issued", "grievance", "answered", "revoked"]),
  on: IsoDate,
  by: Id,
});

export const WarningCase = z.object({
  id: Id,
  /** WRN-2026-0001. */
  reference: z.string(),
  employeeId: Id,
  ruleId: WarningCaseRule,
  rung: WarningRung,
  nextRung: WarningRung.nullable(),
  ladderEnded: z.boolean(),
  evidence: z.array(IsoDate),
  threshold: z.number().int(),
  windowDays: z.number().int(),
  status: WarningCaseStatus,
  bookedOn: IsoDate,
  bookedBy: Id,
  letter: z.object({ en: z.string(), ar: z.string() }),
  edited: z.boolean(),
  reason: z.string(),
  statement: Note.extend({ forPerson: z.boolean() }).nullable(),
  issuedOn: IsoDate.nullable(),
  grievance: Note.nullable(),
  outcome: Note.nullable(),
  sanction: WarningSanction.nullable(),
  /** The 60-day clock once a statement exists; shown, never held. */
  imposeLeft: z.number().int().nullable(),
  events: z.array(WarningEvent),
  createdAt: Timestamp,
});
export type WarningCase = z.infer<typeof WarningCase>;
export const WarningCaseList = listOf(WarningCase);

export const WarningCaseQuery = z.object({
  employeeId: Id.optional(),
  status: WarningCaseStatus.optional(),
});

/** The justification of one day (24bl); only an accepted one counts. */
export const DayJustificationStatus = z.enum(["submitted", "accepted",
  "declined"]);
export type DayJustificationStatus = z.infer<typeof DayJustificationStatus>;

export const DayJustificationCreate = z.object({
  /** Omitted: the caller's own employee record. */
  employeeId: Id.optional(),
  date: IsoDate,
  factKind: WarningRuleKind,
  reason: text(1, 2000),
});
export type DayJustificationCreate = z.infer<typeof DayJustificationCreate>;

export const DayJustificationDecision = z.object({
  accept: z.boolean(),
  note: text(1, 1000).optional(),
});
export type DayJustificationDecision =
  z.infer<typeof DayJustificationDecision>;

export const DayJustification = z.object({
  id: Id,
  employeeId: Id,
  date: IsoDate,
  factKind: WarningRuleKind,
  reason: z.string(),
  status: DayJustificationStatus,
  submittedBy: Id,
  submittedByRole: z.string(),
  submittedAt: Timestamp,
  decidedBy: Id.nullable(),
  decidedAt: Timestamp.nullable(),
  decisionNote: z.string().nullable(),
});
export type DayJustification = z.infer<typeof DayJustification>;
export const DayJustificationList = listOf(DayJustification);

export const DayJustificationQuery = z.object({
  employeeId: Id.optional(),
  from: IsoDate.optional(),
  to: IsoDate.optional(),
  status: DayJustificationStatus.optional(),
});
