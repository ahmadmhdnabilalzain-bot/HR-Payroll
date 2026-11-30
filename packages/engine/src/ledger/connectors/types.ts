import type {
  ClientAccount,
  ExportCell,
  ExportJournal,
} from "../export";

/**
 * Named connectors (LEDGER 24cv). A connector is a MAPPER: it writes
 * the journals in the column layout of a target's import file, and it
 * reads a supplier or customer file in that layout. It calls nobody. The
 * layouts are modelled on each product's published import format; they
 * are no endorsement is implied by the vendor.
 */
export const CONNECTOR_IDS = ["xero", "quickbooks", "zoho", "tally", "sap",
  "oracle", "odoo", "dynamics"] as const;
export type ConnectorId = (typeof CONNECTOR_IDS)[number];

export type PartyKind = "supplier" | "customer";

/** What every supplier or customer row carries, in any layout. */
export const PARTY_FIELDS = ["code", "name", "email", "phone", "currency",
  "terms"] as const;
export type PartyField = (typeof PARTY_FIELDS)[number];
export type Party = Record<PartyField, string>;

/** One column of a party file: a field, or a constant the layout has. */
export type PartyColumn = PartyField | { fixed: string };

export interface PartyLayout {
  header: readonly string[];
  columns: readonly PartyColumn[];
  /** Fields that must not be blank in this layout. */
  required: readonly PartyField[];
}

/** One written journal line: its cells, and what it adds to the totals. */
export interface LineFact {
  cells: ExportCell[];
  debit: bigint;
  credit: bigint;
}

export type AccountOf = (ours: string) => ClientAccount | undefined;

export interface JournalOpts {
  currency: string;
  accountOf: AccountOf;
}

export interface Target {
  id: ConnectorId;
  /** The product's name, used only as a plain label. */
  name: string;
  header: readonly string[];
  /** Cells for every line, in order. Accounts are already mapped. */
  lines(journals: readonly ExportJournal[], o: JournalOpts): LineFact[];
  /** Reads one written row back: debit and credit in fils. */
  readBack(row: readonly string[]): { debit: bigint; credit: bigint } | null;
  supplier: PartyLayout;
  customer: PartyLayout;
}
