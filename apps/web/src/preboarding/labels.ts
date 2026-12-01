import type { DocKind, DocState } from "./model";
import type { WordKey, W } from "./words";

const KIND_WORD: Record<DocKind, WordKey> = {
  passport: "kindPassport", "visa-page": "kindVisa",
  "emirates-id": "kindEid", photo: "kindPhoto",
  certificate: "kindCert", "bank-letter": "kindBank",
};

export const kindWord = (w: W, k: DocKind): string => w(KIND_WORD[k]);

const STATE_WORD: Record<DocState, WordKey> = {
  missing: "missing", uploaded: "toVerify", verified: "verifiedWord",
  rejected: "rejected",
};

export const stateWord = (w: W, st: DocState): string =>
  w(STATE_WORD[st]);

const DOC_WORD: Record<string, WordKey> = {
  contract: "docContract", "code-of-conduct": "docConduct",
  "data-policy": "docData",
};

/** A document to sign, by its id from the template. */
export const docName = (w: W, id: string): string => {
  const key = DOC_WORD[id];
  return key === undefined ? id : w(key);
};
