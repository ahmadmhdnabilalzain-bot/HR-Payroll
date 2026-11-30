import type { PortAdapterInfo } from "../port";

/**
 * The seam to wherever the company's revenue lives (its accounting
 * system or its CRM). The screen reads only what this returns.
 *
 * What the contract allows: revenue for the whole company or for one
 * DEPARTMENT, as a whole number of fils over a period. What it does not
 * allow, ever: revenue, deals, contacts or notes attributed to a named
 * person, a customer's private content, messages, or a location. A real
 * adapter that cannot give department figures returns the company row
 * only; the screen then shows the company figure and asks the company
 * to type the department figures itself.
 *
 * The demo adapter (demo-adapter.ts) reads this app's own sales
 * invoices and is labelled as a demo adapter on the screen. A real
 * accounting or CRM connector is a later job that needs the client's
 * own account and a data-protection review.
 */
export interface RevenueQuery {
  /** First day (ISO), inclusive. */
  from: string;
  /** Last day (ISO), inclusive. */
  to: string;
  /** The departments the screen would like figures for. */
  departmentIds: readonly string[];
}

export interface RevenueRow {
  scope: "company" | "department";
  /** Set when `scope` is "department"; null for the company. */
  departmentId: string | null;
  fils: bigint;
  /** What the figure is, in a plain sentence ("net of VAT, issued"). */
  basis: string;
}

export interface RevenueReading {
  adapter: PortAdapterInfo;
  rows: readonly RevenueRow[];
}

export interface RevenuePort {
  read(q: RevenueQuery): RevenueReading;
}
