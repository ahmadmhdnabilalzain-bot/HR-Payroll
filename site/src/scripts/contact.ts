import {
  normalise,
  validate,
  type ContactError,
  type ContactField,
} from "../lib/contact";

interface Messages {
  errors: Record<
    "name" | "email" | "emailInvalid" | "message" | "tooLong" | "subject" | "consent",
    string
  >;
  sending: string;
  sent: string;
  failed: string;
  limited: string;
  unsure: string;
}

/** The message for one field's error code; empty when there is none. */
function textFor(
  field: ContactField,
  code: ContactError | undefined,
  messages: Messages,
): string {
  switch (code) {
    case "required":
      return field === "subject" || field === "consent" ? "" : messages.errors[field];
    case "choice":
      return messages.errors.subject;
    case "consent":
      return messages.errors.consent;
    case "email":
      return messages.errors.emailInvalid;
    case "too-long":
      return messages.errors.tooLong;
    default:
      return "";
  }
}

/** 429: too many requests for now. 504: no confirmation in time, so the
 * request may have been sent. Anything else: the general sentence. */
function failureText(status: number, messages: Messages): string {
  if (status === 429) return messages.limited;
  if (status === 504) return messages.unsure;
  return messages.failed;
}

const form = document.querySelector<HTMLFormElement>("form[data-contact]");

if (form !== null) {
  // With scripts on, this file shows the errors; with scripts off the
  // browser's own checks run and the form posts to a result page.
  form.noValidate = true;
  const messages = JSON.parse(form.dataset.messages ?? "{}") as Messages;
  const status = form.querySelector<HTMLElement>("[data-status]");
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const fields: ContactField[] = ["name", "email", "message", "subject", "consent"];

  // A radio group answers with a list: its first button stands for it.
  const control = (field: ContactField) => {
    const item = form.elements.namedItem(field);
    const one = item instanceof RadioNodeList ? item[0] : item;
    return one as HTMLInputElement | HTMLTextAreaElement;
  };

  const show = (field: ContactField, text: string) => {
    const el = control(field);
    const error = document.getElementById(`c-${field}-error`);
    if (error === null) return;
    error.textContent = text;
    error.hidden = text === "";
    if (text === "") el.removeAttribute("aria-invalid");
    else el.setAttribute("aria-invalid", "true");
  };

  const say = (text: string, state: "idle" | "ok" | "error") => {
    if (status === null) return;
    status.textContent = text;
    status.dataset.state = state;
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const input = normalise({ ...data, consent: data.consent === "on" });
    const errors = validate(input);
    let first: ContactField | undefined;
    for (const field of fields) {
      const text = textFor(field, errors[field], messages);
      show(field, text);
      if (text !== "" && first === undefined) first = field;
    }
    if (first !== undefined) {
      say("", "idle");
      control(first).focus();
      return;
    }

    // Shown, and announced, for the whole wait: a real send takes several
    // seconds. No time limit is set here; the server's own limits answer.
    say(messages.sending, "idle");
    form.setAttribute("aria-busy", "true");
    if (button !== null) button.disabled = true;
    fetch(form.action, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ ...input, website: data.website ?? "" }),
    })
      .then((response) => {
        if (response.ok) {
          form.reset();
          say(messages.sent, "ok");
        } else {
          say(failureText(response.status, messages), "error");
        }
      })
      // The connection failed. Online, the request may already have left
      // and arrived, so say that; offline, nothing was sent.
      .catch(() => say(navigator.onLine ? messages.unsure : messages.failed, "error"))
      .finally(() => {
        form.removeAttribute("aria-busy");
        if (button !== null) button.disabled = false;
      });
  });
}
