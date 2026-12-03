/** Contact form rules, shared by the page script and the server function. */
export const LIMITS = { name: 120, email: 254, message: 4000 } as const;

export type ContactField = "name" | "email" | "message";
export type ContactError = "required" | "too-long" | "email";

export interface ContactInput {
  name: string;
  email: string;
  message: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalise(raw: Record<string, unknown>): ContactInput {
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  return {
    name: text(raw.name),
    email: text(raw.email),
    message: text(raw.message),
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
  if (errors.email === undefined && !EMAIL.test(input.email)) {
    errors.email = "email";
  }
  return errors;
}
