import type { Area } from "../nav/types";
import { AREAS as CLOSE } from "./close/areas";
import { AREAS as EINVOICE } from "./einvoice/areas";
import { AREAS as INTEGRITY } from "./integrity/areas";
import { AREAS as PAYX } from "./payx/areas";
import { AREAS as RECURRING } from "./recurring/areas";
import { AREAS as STATEMENTS } from "./statements/areas";

/** The books pages, in Reports under "Finance links". The module's
 * sector flag keeps them out of the bank demo's panels. */
export const AREAS: readonly Area[] = [...STATEMENTS, ...CLOSE,
  ...RECURRING, ...EINVOICE, ...PAYX, ...INTEGRITY];

/** The area ids, for the finance seats' grants (nav/seats.ts). */
export const BOOKS_AREA_IDS: readonly string[] = AREAS.map((a) => a.id);
