/** A Worker binding that accepts a request, as a service binding does. */
export interface ServiceBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  /** The contact-sender Worker. Absent until the Pages project binds it. */
  CONTACT_SENDER?: ServiceBinding;
}

/** Page language the sender puts in the e-mail. */
export type PageLanguage = "en" | "ar" | "unknown";
