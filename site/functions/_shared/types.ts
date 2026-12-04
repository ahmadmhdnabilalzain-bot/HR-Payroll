import type { KvLike } from "../../src/lib/outbox";

/** A Worker binding that accepts a request, as a service binding does. */
export interface ServiceBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  /** The contact-sender Worker. Absent until the Pages project binds it. */
  CONTACT_SENDER?: ServiceBinding;
  /**
   * KV namespace that holds a message until it is delivered (up to 7
   * days). Absent: the Function sends inside the request, as before.
   */
  OUTBOX?: KvLike;
}

/** Page language the sender puts in the e-mail. */
export type PageLanguage = "en" | "ar" | "unknown";
