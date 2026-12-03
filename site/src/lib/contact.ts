/** Contact form rules, shared by the page script and the server function. */
export const LIMITS = { name: 120, email: 254, message: 4000 } as const;

/** What the visitor writes about. It goes into the e-mail's subject. */
const SUBJECTS = ["demo", "privacy", "other"] as const;
export type ContactSubject = (typeof SUBJECTS)[number];

/** The date of the privacy notice a consent refers to. It must match the
 * "Last updated" line of the privacy page (a unit test checks it). */
export const NOTICE_DATE = "3 December 2026";

export type ContactField = "name" | "email" | "message" | "subject" | "consent";
export type ContactError = "required" | "too-long" | "email" | "choice" | "consent";

export interface ContactInput {
  name: string;
  email: string;
  message: string;
  /** Empty when the value sent is not one of SUBJECTS. */
  subject: ContactSubject | "";
  /** True only when the box was ticked. */
  consent: boolean;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Control characters (C0 and C1) and format marks (direction overrides and
 * isolates, zero-width characters, the soft hyphen). None belongs in an
 * address, and this one is used as the reply-to of an e-mail.
 */
const UNSAFE_IN_ADDRESS = /[\p{Cc}\p{Cf}]/u;

export function normalise(raw: Record<string, unknown>): ContactInput {
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  return {
    name: text(raw.name),
    email: text(raw.email),
    message: text(raw.message),
    subject: SUBJECTS.find((s) => s === raw.subject) ?? "",
    // The page script sends true; a plain form post sends "on".
    consent: raw.consent === true || raw.consent === "on",
  };
}

export function validate(
  input: ContactInput,
): Partial<Record<ContactField, ContactError>> {
  const errors: Partial<Record<ContactField, ContactError>> = {};
  for (const field of ["name", "email", "message"] as const) {
    const value = input[field];
    if (value === "") errors[field] = "required";
    else if (value.length > LIMITS[field]) errors[field] = "too-long";
  }
  if (
    errors.email === undefined &&
    (!EMAIL.test(input.email) || UNSAFE_IN_ADDRESS.test(input.email))
  ) {
    errors.email = "email";
  }
  if (input.subject === "") errors.subject = "choice";
  if (!input.consent) errors.consent = "consent";
  return errors;
}
