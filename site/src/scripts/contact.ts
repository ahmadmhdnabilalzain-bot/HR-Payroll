import { normalise, validate, type ContactField } from "../lib/contact";

interface Messages {
  errors: Record<"name" | "email" | "emailInvalid" | "message" | "tooLong", string>;
  sending: string;
  sent: string;
  failed: string;
  notConnected: string;
}

const form = document.querySelector<HTMLFormElement>("form[data-contact]");

if (form !== null) {
  const messages = JSON.parse(form.dataset.messages ?? "{}") as Messages;
  const status = form.querySelector<HTMLElement>("[data-status]");
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const fields: ContactField[] = ["name", "email", "message"];

  const control = (field: ContactField) =>
    form.elements.namedItem(field) as HTMLInputElement | HTMLTextAreaElement;

  const show = (field: ContactField, text: string) => {
    const el = control(field);
    const error = document.getElementById(`${el.id}-error`);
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
    const input = normalise(data);
    const errors = validate(input);
    let first: ContactField | undefined;
    for (const field of fields) {
      const code = errors[field];
      let text = "";
      if (code === "required") text = messages.errors[field];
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
        } else if (response.status === 503 || response.status === 404) {
          say(messages.notConnected, "error");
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
