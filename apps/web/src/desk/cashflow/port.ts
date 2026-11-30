import type { Fils } from "@payroll/engine";
import type { PortAdapterInfo } from "../port";

/**
 * The two seams the cash-flow forecast reads through (LEDGER 24i). The
 * balance and the receivables are the company's own and live in its
 * bank and its books; the screen reads only what these interfaces
 * return. The contract carries a balance, a day, and for each
 * receivable a document number, a due day and an amount: never an
 * account number, a customer's private content, a message or a
 * location. The forecast alerts and forecasts only: nothing here
 * offers financing, lending or credit, and nothing moves money (that
 * is a licensed activity). A live adapter is a later job that needs the
 * client's own bank and ledger access.
 */
export interface BalanceReading {
  adapter: PortAdapterInfo;
  /** What the bank shows as available, in whole fils. */
  balance: Fils;
  /** The day the balance was read: the demo's today, never a clock. */
  asOf: string;
}

export interface Receivable {
  /** A document number the company's books give, e.g. an invoice. */
  id: string;
  /** The day the money is due, ISO. */
  due: string;
  amount: Fils;
}

export interface ReceivablesReading {
  adapter: PortAdapterInfo;
  items: readonly Receivable[];
}

export interface BalancePort { read(): BalanceReading }
export interface ReceivablesPort { read(): ReceivablesReading }
