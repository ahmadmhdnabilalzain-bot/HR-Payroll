import { z } from "zod";
import {
  Id,
  IsoDate,
  listOf,
  Money,
  SignedMoney,
  text,
} from "../primitives";
import { Trn } from "../receipts";
import { VatTreatment } from "./categories";
import { VatDocumentKind } from "./ledger";
import { Emirate } from "./profile";
import {
  TAX_NOT_ADVICE,
  VAT201_LAYOUT_NOTE,
  VAT_EXPORT_NOTE,
} from "./statements";

/** Boxes 2, 6 and 7 come from EmaraTax; never computed. */
export const FtaBoxPut = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("not-entered") }),
  z.object({ kind: z.literal("none") }),
  z.object({ kind: z.literal("entered"), amount: SignedMoney,
    vat: SignedMoney }),
]);
export type FtaBoxPut = z.infer<typeof FtaBoxPut>;

export const ADJUSTMENT_KEYS = ["1:AZ", "1:DU", "1:SH", "1:AJ", "1:UQ",
  "1:RK", "1:FU", "3", "9", "10"] as const;

export const VatReturnAdjustments = z.object(Object.fromEntries(
  ADJUSTMENT_KEYS.map((k) => [k, SignedMoney.optional()]))).strict();

export const VatReturnInputs = z.object({
  box2: FtaBoxPut,
  box6: FtaBoxPut,
  box7: FtaBoxPut,
  adjustments: VatReturnAdjustments,
  refundRequested: z.boolean(),
});
export type VatReturnInputs = z.infer<typeof VatReturnInputs>;

export const BoxView = z.object({
  box: z.string(),
  emirate: Emirate.nullable(),
  /** The guide's box name as quoted by the engine (Ruling 4). */
  guideLabel: z.string(),
  amount: SignedMoney.nullable(),
  vat: SignedMoney.nullable(),
  adjustment: SignedMoney.nullable(),
});
export type BoxView = z.infer<typeof BoxView>;

export const VatPeriodView = z.object({
  start: IsoDate,
  end: IsoDate,
  dueDate: IsoDate,
  rolled: z.boolean(),
  returnId: Id.nullable(),
  status: z.enum(["open", "draft", "marked-filed"]),
  dueRule: z.object({ status: z.string(), sourceNote: z.string()
    .nullable() }),
});
export const VatPeriodList = listOf(VatPeriodView);
export const VatPeriodQuery = z.object({ from: IsoDate, to: IsoDate });

export const VatReturnStatus = z.enum(["draft", "marked-filed"]);

const Problem = z.object({ code: z.string(), docIds: z.array(Id),
  box: z.string().nullable() });
const Warning = z.object({ code: z.string(), box: z.string().nullable(),
  periodStart: IsoDate.nullable() });

const totals = {
  box12: SignedMoney.nullable(),
  box13: SignedMoney.nullable(),
  box14: SignedMoney.nullable(),
  box15: z.boolean().nullable(),
};

export const VatReturn = z.object({
  id: Id,
  periodStart: IsoDate,
  periodEnd: IsoDate,
  dueDate: IsoDate,
  status: VatReturnStatus,
  completeness: z.enum(["complete", "incomplete"]),
  version: z.number().int().min(1),
  inputs: VatReturnInputs,
  boxes: z.array(BoxView),
  ...totals,
  problems: z.array(Problem),
  warnings: z.array(Warning),
  decision17Mismatches: z.array(Id),
  documentCount: z.number().int().min(0),
  snapshotHash: z.string().regex(/^[0-9a-f]{64}$/),
  /**
   * A draft whose documents, source claims or calendar changed since it
   * was computed: compute it again. Never true for a filed return.
   */
  stale: z.boolean(),
  notComputed: z.array(z.string()),
  filed: z.object({ filedOn: IsoDate, ftaReference: z.string(),
    markedBy: Id }).nullable(),
  layoutNote: z.literal(VAT201_LAYOUT_NOTE),
  note: z.literal(TAX_NOT_ADVICE),
});
export type VatReturn = z.infer<typeof VatReturn>;

export const VatReturnCompute = z.object({ periodStart: IsoDate });
export const MarkFiled = z.object({
  filedOn: IsoDate,
  ftaReference: text(1, 60),
  checklistConfirmed: z.literal(true),
});
export const ExportQuery = z.object({
  format: z.enum(["json", "csv"]).optional(),
});

export const Vat201Export = z.object({
  schema: z.literal("payroll.vat201.v1"),
  trn: Trn,
  legalName: z.string(),
  periodStart: IsoDate,
  periodEnd: IsoDate,
  dueDate: IsoDate,
  boxes: z.array(BoxView),
  ...totals,
  documentCount: z.number().int().min(0),
  snapshotHash: z.string().regex(/^[0-9a-f]{64}$/),
  completeness: z.enum(["complete", "incomplete"]),
  layout: z.literal(VAT201_LAYOUT_NOTE),
  note: z.literal(VAT_EXPORT_NOTE),
});
export type Vat201Export = z.infer<typeof Vat201Export>;

export const RegisterRow = z.object({
  documentId: Id,
  direction: z.enum(["sale", "purchase"]),
  kind: VatDocumentKind,
  documentNumber: z.string(),
  taxDate: IsoDate,
  counterpartyName: z.string(),
  counterpartyTrn: z.string().nullable(),
  treatment: VatTreatment,
  emirate: Emirate.nullable(),
  net: Money,
  vat: Money,
  claimedVat: Money.nullable(),
  /** The guide box the document lands in; null when in none. */
  box: z.string().nullable(),
});

export const DocumentRegister = z.object({
  periodStart: IsoDate,
  rows: z.array(RegisterRow),
  note: z.literal(VAT_EXPORT_NOTE),
});
export type DocumentRegister = z.infer<typeof DocumentRegister>;

export const VatChecklistItem = z.object({
  id: z.string(),
  text: z.string(),
  /** null where the product cannot tell. */
  done: z.boolean().nullable(),
});
export type VatChecklistItem = z.infer<typeof VatChecklistItem>;

export const UploadChecklist = z.object({
  returnId: Id,
  items: z.array(VatChecklistItem),
  note: z.literal(VAT_EXPORT_NOTE),
});
