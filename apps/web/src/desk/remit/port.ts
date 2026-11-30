import type { Fils } from "@payroll/engine";
import type { PortAdapterInfo } from "../port";

/**
 * The seam to a licensed exchange or bank partner (LEDGER 24h, 24q:
 * another party's licensed activity goes only through a licensed
 * partner connector). The product never exchanges, holds or moves
 * money. The contract carries a currency code, an amount of dirhams
 * and a label the employee typed; it never carries a bank account
 * number, an IBAN, a message, a document or a location: the employee
 * gives their account details to the partner, not to this product. A
 * named licensed partner is a later job that needs the client's own
 * account and counsel's view of the labour-law and WPS position.
 */
export interface PartnerCurrency {
  code: string;
  name: { en: string; ar: string };
}

export interface QuoteRequest {
  currency: string;
  /** Dirhams to be converted, whole fils. */
  amount: Fils;
}

export interface Quote {
  adapter: PortAdapterInfo;
  currency: string;
  /** Units of the currency for 1 AED, times 1,000,000. */
  rateMicro: bigint;
  /** The partner's fee for the instruction, in fils of AED. */
  fee: Fils;
  /** True while the rate is a made-up sample. */
  sample: boolean;
}

export interface InstructionRequest extends QuoteRequest {
  /** The record's own opaque reference in this product. The label the
   * employee typed for the beneficiary stays in the app and never goes
   * through the port. */
  ref: string;
}

export interface InstructionReceipt {
  adapter: PortAdapterInfo;
  /** The partner's reference; for the demo, a made-up one. */
  reference: string;
  /** False for the demo adapter: nothing was sent anywhere. */
  sent: boolean;
}

export interface RemittancePartnerPort {
  info: PortAdapterInfo;
  currencies(): readonly PartnerCurrency[];
  quote(r: QuoteRequest): Quote | null;
  instruct(r: InstructionRequest): InstructionReceipt;
}
