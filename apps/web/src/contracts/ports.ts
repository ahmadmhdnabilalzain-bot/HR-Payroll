import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { LinkKind } from "./model";

/**
 * Contracts' side of its four ports (contract rules 1 and 3). Contracts
 * never imports the documents, CRM, purchase or payables modules: each
 * adapter in wiring/ calls the `set...Port` below once at load with the
 * real thing. While none is set, the fallback stands in and Contracts
 * works whole, with no picker and a free-text reference (a file name,
 * a deal name, an order number, a supplier name).
 *
 * What a port carries is plain data: `host` is the demo's data and state
 * together, handed to the adapter, which knows the other module's slice.
 */
export interface PortHost { d: DemoData; s: DemoState }

export interface PortOption { id: string; label: string }

export interface RecordPort {
  /** "none" for the fallback, else the module's name. */
  id: string;
  present: boolean;
  /** Records whose name matches the text (empty text: the first few). */
  search(host: PortHost, text: string): readonly PortOption[];
  /** The record's name now, or null when it is gone or not allowed. */
  label(host: PortHost, id: string): string | null;
  /** Where the record opens, or null. */
  href(id: string): string | null;
}

/** The documents module as Contracts sees it. */
export type DocumentsPort = RecordPort;

const none = (id: string): RecordPort => ({ id, present: false,
  search: () => [], label: () => null, href: () => null });

export const NO_DOCUMENTS: DocumentsPort = none("none");
export const NO_DEALS: RecordPort = none("none");
export const NO_PURCHASE: RecordPort = none("none");
export const NO_SUPPLIERS: RecordPort = none("none");

let docs: DocumentsPort = NO_DOCUMENTS;
let deals: RecordPort = NO_DEALS;
let purchase: RecordPort = NO_PURCHASE;
let suppliers: RecordPort = NO_SUPPLIERS;

export const documentsPort = (): DocumentsPort => docs;
export const dealPort = (): RecordPort => deals;
export const purchasePort = (): RecordPort => purchase;
export const suppliersPort = (): RecordPort => suppliers;

/** Adapters call these once at load; pass the NO_ value to take one out
 * (tests do). */
export function setDocumentsPort(p: DocumentsPort): void { docs = p; }
export function setDealPort(p: RecordPort): void { deals = p; }
export function setPurchasePort(p: RecordPort): void { purchase = p; }
export function setSuppliersPort(p: RecordPort): void { suppliers = p; }

/** The port that answers for a link kind. */
export function portFor(k: LinkKind): RecordPort {
  return k === "deal" ? deals : k === "purchase" ? purchase : suppliers;
}

/** A link's text as shown now: the other module's name for the record
 * when its port is on and still knows it, else the text as written. */
export function linkText(host: PortHost, k: LinkKind, refId: string,
  written: string): string {
  const p = portFor(k);
  if (!p.present || refId === "") return written;
  return p.label(host, refId) ?? written;
}
