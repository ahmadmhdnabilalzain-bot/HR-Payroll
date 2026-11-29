import { expiry } from "./resolve-people";
import type { Resolver } from "./types";

/** A document is a paper with an end date: the same record as an
 * expiry, shown under its own item kind. */
export const documentOf: Resolver = (c, id) => {
  const m = expiry(c, id);
  return m === null ? null : { ...m, type: "document" };
};
