import { normalise, validate, type ContactField } from "../lib/contact";

interface Messages {
  errors: Record<
    "name" | "email" | "emailInvalid" | "message" | "tooLong" | "subject" | "consent",
    string
  >;
  sending: string;
  sent: string;
  failed: string;
}

const form = document.querySelector<HTMLFormElement>("form[data-contact]");

if (form !== null) {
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
      const code = errors[field];
      let text = "";
      if (code === "required" && field !== "subject" && field !== "consent") {
        text = messages.errors[field];
      } else if (code === "choice") text = messages.errors.subject;
      else if (code === "consent") text = messages.errors.consent;
      else if (code === "email") text = messages.errors.emailInvalid;
      else if (code === "too-long") text = messages.errors.tooLong;
      show(field, text);
      if (text !== "" && first === undefined) first = field;
    }
    if (first !== undefined) {
      say("", "idle");
      control(first).focus();
      return;
    }

    say(messages.sending, "idle");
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
          say(messages.failed, "error");
        }
      })
      .catch(() => say(messages.failed, "error"))
      .finally(() => {
        if (button !== null) button.disabled = false;
      });
  });
}
