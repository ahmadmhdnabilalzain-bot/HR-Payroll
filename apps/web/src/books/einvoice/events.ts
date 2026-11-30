/**
 * One structured invoice file read into a draft bill. It holds the file
 * name, never the file or an amount; `digest` is the SHA-256 of the
 * file text, so the trail can show which file it was.
 */
export type EinvoiceEvent = {
  kind: "einvoice-import";
  fileName: string;
  /** The supplier the draft names (matched or newly added), or null. */
  supplierId: string | null;
  billId: string;
  /** Checks left on the draft, duplicates included. */
  findings: number;
  digest: string;
};
