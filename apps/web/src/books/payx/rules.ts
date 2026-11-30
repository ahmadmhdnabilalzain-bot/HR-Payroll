import { isValidIsoDate, payxRateProblem } from "@payroll/engine";
import { accountOf } from "../../ledger/accounts";
import type { BooksDraftEvent, BooksEvent } from "../types";
import { fxRoom, payxWorld } from "./model";

/**
 * Why a supplier-extras step may not be added, or null when it may. The
 * string is a stable code with an English and an Arabic word in words.ts
 * (`why.<code>`). Pure: the log and the step are all it reads.
 */
const safe = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n);
const blank = (t: string): boolean => t.trim() === "";
const day = (t: string): boolean => isValidIsoDate(t);

export const isExpenseCode = (code: string): boolean =>
  accountOf(code)?.type === "expense";

export function whyNotPayx(log: readonly BooksEvent[], e: BooksDraftEvent)
  : string | null {
  const w = payxWorld(log);
  const ids = (k: string): string[] => log.flatMap((x) => x.kind === k &&
    "id" in x ? [x.id] : []);
  switch (e.kind) {
    case "payx-fx-bill": {
      if (blank(e.id) || ids("payx-fx-bill").includes(e.id)) {
        return "dup-id";
      }
      if (blank(e.supplierId)) return "no-supplier";
      if (blank(e.number)) return "no-number";
      if (!day(e.issueDate) || (e.dueDate !== "" && !day(e.dueDate)) ||
        !day(e.rateDate)) return "bad-date";
      if (!/^[A-Z]{3}$/.test(e.currency) || e.currency === "AED") {
        return "bad-currency";
      }
      if (!safe(e.rate) || payxRateProblem(BigInt(e.rate)) !== null) {
        return "bad-rate";
      }
      if (blank(e.rateSource)) return "no-rate-source";
      if (e.lines.length === 0) return "no-lines";
      for (const l of e.lines) {
        if (blank(l.description)) return "no-description";
        if (!safe(l.foreign) || l.foreign <= 0 || !safe(l.vat) ||
          l.vat < 0) return "bad-amount";
        if (!isExpenseCode(l.account)) return "bad-account";
      }
      return w.fx.some((b) => b.supplierId === e.supplierId &&
        b.number.trim() === e.number.trim() && b.currency === e.currency &&
        b.state !== "declined") ? "dup-bill" : null;
    }
    case "payx-fx-decide": {
      const b = w.fx.find((x) => x.id === e.id);
      if (b === undefined) return "no-bill";
      if (b.state !== "waiting") return "decided";
      if (e.by === b.by) return "same-person";
      return e.verdict === "decline" && blank(e.reason) ? "no-reason"
        : null;
    }
    case "payx-fx-pay": {
      const b = w.fx.find((x) => x.id === e.billId);
      if (b === undefined || b.state !== "signed") return "not-signed";
      if (blank(e.id) || ids("payx-fx-pay").includes(e.id)) {
        return "dup-id";
      }
      if (!safe(e.foreign) || e.foreign <= 0) return "bad-amount";
      if (BigInt(e.foreign) > fxRoom(b)) return "over-remaining";
      if (!safe(e.rate) || payxRateProblem(BigInt(e.rate)) !== null) {
        return "bad-rate";
      }
      if (blank(e.rateSource)) return "no-rate-source";
      return day(e.rateDate) && day(e.paidOn) ? null : "bad-date";
    }
    case "payx-credit": {
      if (blank(e.id) || ids("payx-credit").includes(e.id)) {
        return "dup-id";
      }
      if (blank(e.number)) return "no-number";
      if (!day(e.date)) return "bad-date";
      if (blank(e.reason)) return "no-reason";
      if (!safe(e.amount) || e.amount <= 0) return "bad-amount";
      if (e.of === "fx") {
        const b = w.fx.find((x) => x.id === e.billId);
        if (b === undefined || b.state !== "signed") return "not-signed";
        return BigInt(e.amount) > fxRoom(b) ? "over-remaining" : null;
      }
      if (e.base === null) return "no-base";
      if (e.amount > e.base.remaining || e.amount > e.base.gross) {
        return "over-remaining";
      }
      const held = w.credits.filter((c) => c.of === "ap" &&
        c.billId === e.billId && c.state !== "declined")
        .reduce((a, c) => a + c.amount, 0n);
      return BigInt(e.amount) + held > BigInt(e.base.gross)
        ? "over-remaining" : null;
    }
    case "payx-credit-decide": {
      const c = w.credits.find((x) => x.id === e.id);
      if (c === undefined) return "no-credit";
      if (c.state !== "waiting") return "decided";
      if (e.by === c.by) return "same-person";
      if (e.verdict === "decline") return blank(e.reason) ? "no-reason"
        : null;
      if (c.of === "fx") {
        const b = w.fx.find((x) => x.id === c.billId);
        return b === undefined || c.amount > b.owedForeign
          ? "over-remaining" : null;
      }
      const signed = w.credits.filter((x) => x.of === "ap" &&
        x.billId === c.billId && x.state === "signed" && x.id !== c.id)
        .reduce((a, x) => a + x.amount, 0n);
      return c.base === null || c.amount + signed > BigInt(c.base.gross)
        ? "over-remaining" : null;
    }
    case "payx-file":
      return blank(e.batchRef) ? "no-batch" : blank(e.layout)
        ? "no-layout" : null;
    default:
      return null;
  }
}
