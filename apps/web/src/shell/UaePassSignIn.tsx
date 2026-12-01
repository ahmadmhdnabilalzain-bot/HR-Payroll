import { useState, type FormEvent } from "react";
import { useSignIn } from "../demo/actions";
import type { DemoData } from "../demo/data/types";
import { signInStaff } from "../demo/sign-in";
import type { Role } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { uaepassStrings, type UaePassKey } from "./uaepass-strings";
import {
  hashEmiratesId, linkPerson, maskedEmiratesId, normaliseEmiratesId,
  readUaePass, useUaePass, writeUaePass, type UaePassRefusal,
} from "./uaepass-state";
import s from "./UaePassSignIn.module.css";

const REFUSAL: Record<UaePassRefusal, UaePassKey> = {
  UAEPASS_DISABLED: "errDisabled",
  UAEPASS_ALREADY_LINKED: "errAlready",
  UAEPASS_ID_IN_USE: "errInUse",
};

/**
 * The demo connector's sign-in, shown only while the Setup switch is on.
 * The button opens a small form: an Emirates ID, and the demo person it
 * links to. Signing in then works as for any other person on this screen.
 */
export function UaePassSignIn(p: { data: DemoData;
  onSignedIn(role: Role): void }) {
  const { lang } = useLocale();
  const u = uaepassStrings[lang];
  const state = useUaePass();
  const signIn = useSignIn();
  const people = signInStaff(p.data).flatMap((id) => {
    const e = p.data.people.person(id);
    return e === null ? [] : [{ id, name: e.name[lang] }];
  });
  const [open, setOpen] = useState(false);
  const [emiratesId, setEmiratesId] = useState("");
  const [personId, setPersonId] = useState(people[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!state.enabled) return null;
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const digits = normaliseEmiratesId(emiratesId);
    if (digits === null) return setError(u.errInvalid);
    if (globalThis.crypto?.subtle === undefined) {
      return setError(u.errUnavailable);
    }
    setBusy(true);
    const hash = await hashEmiratesId(digits);
    const r = linkPerson(readUaePass(), personId, hash,
      p.data.people.asOf);
    setBusy(false);
    if (!r.ok) return setError(u[REFUSAL[r.code]]);
    writeUaePass(r.state);
    signIn({ role: "employee", meId: personId });
    p.onSignedIn("employee");
  };
  return (
    <section className={s.wrap} aria-label={u.buttonLabel}>
      <Button variant="secondary" size="l" className={s.button}
        aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {u.buttonLabel}
      </Button>
      <p className={s.note}>{u.demoNote}</p>
      {open && (
        <form className={s.form} onSubmit={(e) => void onSubmit(e)}>
          <h3 className={s.title}>{u.formTitle}</h3>
          <label className={s.field}>
            <span className={s.label}>{u.idLabel}</span>
            <input className={s.input} type="text" inputMode="numeric"
              autoComplete="off" value={emiratesId}
              placeholder="784-1990-1234567-1" aria-describedby="uaepass-hint"
              onChange={(e) => setEmiratesId(e.target.value)} />
          </label>
          <p id="uaepass-hint" className={s.hint}>{u.idHint}</p>
          <label className={s.field}>
            <span className={s.label}>{u.personLabel}</span>
            <select className={s.input} value={personId}
              onChange={(e) => setPersonId(e.target.value)}>
              {people.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>))}
            </select>
          </label>
          {error !== null && (
            <p className={s.error} role="alert">{error}</p>)}
          <div className={s.actions}>
            <Button type="submit" variant="primary" size="l"
              loading={busy}>{u.submit}</Button>
            <Button type="button" variant="quiet" size="l"
              onClick={() => setOpen(false)}>{u.cancel}</Button>
          </div>
        </form>
      )}
    </section>
  );
}

/** The masked form of a valid ID, for a line after linking. */
export function linkedText(lang: "en" | "ar", digits: string): string {
  return uaepassStrings[lang].linkedAs
    .replace("{masked}", maskedEmiratesId(digits));
}
