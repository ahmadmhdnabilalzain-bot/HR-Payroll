import { z } from "zod";
import { Id, Money, Timestamp } from "./primitives";

/**
 * Leaver and deduction depth (LEDGER 24av, 24ap): the company setting
 * that puts a leaver's settlement net into the salary file as its own
 * line (off by default: a run is then exactly what it was), the running
 * balance of each loan, and what a run's leavers are owed once their
 * loan balance and deductions are taken off. Owner and HR only.
 */
export const PayLeaverSettingsInput = z.object({
  /** On: a leaver's settlement net joins the salary file. */
  settlementInFile: z.boolean(),
}).strict();
export type PayLeaverSettingsInput = z.infer<typeof PayLeaverSettingsInput>;

export const PayLeaverSettings = z.object({
  settlementInFile: z.boolean(),
  /** 0: never set, so off. */
  version: z.number().int().min(0),
  setBy: Id.nullable(),
  setAt: Timestamp.nullable(),
});
export type PayLeaverSettings = z.infer<typeof PayLeaverSettings>;

export const PayLoanTake = z.object({
  payRunId: Id,
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  taken: Money,
  /** What was left of the loan after this run. */
  balanceAfter: Money,
});

export const PayLoanBalance = z.object({
  deductionId: Id,
  employeeId: Id,
  ref: z.string(),
  /** `settled`: the instalments took all of it. */
  status: z.enum(["open", "settled", "cancelled"]),
  principal: Money,
  instalment: Money,
  taken: Money,
  balance: Money,
  history: z.array(PayLoanTake),
});
export type PayLoanBalance = z.infer<typeof PayLoanBalance>;

export const PayLoanBalanceList = z.object({
  items: z.array(PayLoanBalance),
});
export type PayLoanBalanceList = z.infer<typeof PayLoanBalanceList>;

export const PayLoanBalanceQuery = z.object({
  employeeId: Id.optional(),
}).strict();
export type PayLoanBalanceQuery = z.infer<typeof PayLoanBalanceQuery>;

export const LeaverSettlementLine = z.object({
  employeeId: Id,
  employeeName: z.string(),
  status: z.enum(["computed", "refused"]),
  gratuity: Money,
  leavePay: Money,
  /** The settlement as the payslip states it (outside gross). */
  total: Money,
  /** The loan balance left after this month's instalment. */
  loanBalanceOwed: Money,
  /** Fines and other deductions the caps left unrecovered. */
  deductionsOwed: Money,
  /** Total less what is owed, never below zero. */
  net: Money,
  /** What is owed beyond the settlement (not recovered here). */
  unrecovered: Money,
  /** In the salary file as its own line. */
  inFile: z.boolean(),
  /** Why the settlement is not in the file, when it is not. */
  heldReason: z.enum(["no-payment-account", "not-in-file-setting"])
    .nullable(),
});
export type LeaverSettlementLine = z.infer<typeof LeaverSettlementLine>;

export const PayRunLeaverSettlements = z.object({
  settlementInFile: z.boolean(),
  items: z.array(LeaverSettlementLine),
  /** The settlement part of the file, outside gross and net. */
  fileTotal: Money,
  heldTotal: Money,
});
export type PayRunLeaverSettlements =
  z.infer<typeof PayRunLeaverSettlements>;
