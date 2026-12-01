import { useState, type FormEvent } from "react";
import { useDemo, type Role } from "../demo/state";
import { useSignIn } from "../demo/actions";
import type { DemoData } from "../demo/data/types";
import { signInStaff } from "../demo/sign-in";
import type { EnCatalog } from "../i18n/en";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import {
  linkPerson,
  maskedEmiratesId,
  normaliseEmiratesId,
  type UaePassRefusal,
} from "./uaepass-state";
import s from "./UaePassSignIn.module.css";

type Key = keyof EnCatalog["secUaePass"];

const REFUSAL: Record<UaePassRefusal, Key> = {
  UAEPASS_DISABLED: "errDisabled",
  UAEPASS_ALREADY_LINKED: "errAlready",
  UAEPASS_ID_IN_USE: "errInUse",
};

/**
 * The demo connector's sign-in, shown only while the Feature switches
 * setting for UAE Pass is on (featureOn["uae-pass"]). The button opens a
 * small form: an Emirates ID, and the demo person it links to. The link
 * keeps the masked ID only (the demo store, slice `uaePass`); no UAE Pass
 * service is contacted.
 */
export function UaePassSignIn(p: { data: DemoData;
  onSignedIn(role: Role): void }) {
  const { t, lang } = useLocale();
  const say = (key: Key) => t(`secUaePass.${key}`);
  const { state, dispatch } = useDemo();
  const signIn = useSignIn();
  const people = signInStaff(p.data).flatMap((id) => {
    const e = p.data.people.person(id);
    return e === null ? [] : [{ id, name: e.name[lang] }];
  });
  const [open, setOpen] = useState(false);
  const [emiratesId, setEmiratesId] = useState("");
  const [personId, setPersonId] = useState(people[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const on = state.featureOn["uae-pass"];
  if (!on) return null;
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const digits = normaliseEmiratesId(emiratesId);
    if (digits === null) return setError(say("errInvalid"));
    const maskedId = maskedEmiratesId(digits);
    const r = linkPerson(state.uaePass, personId, maskedId, on);
    if (!r.ok) return setError(say(REFUSAL[r.code]));
    dispatch({ type: "uaepass-link", personId, maskedId });
    signIn({ role: "employee", meId: personId });
    p.onSignedIn("employee");
  };
  return (
    <section className={s.wrap} aria-label={say("buttonLabel")}>
      <Button variant="secondary" size="l"
        aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {say("buttonLabel")}
      </Button>
      <p className={s.note}>{say("demoNote")}</p>
      {open && (
        <form className={s.form} onSubmit={onSubmit}>
          <h3 className={s.title}>{say("formTitle")}</h3>
          <label className={s.field}>
            <span className={s.label}>{say("idLabel")}</span>
            <input className={s.input} type="text" inputMode="numeric"
              autoComplete="off" value={emiratesId}
              placeholder="784-1990-1234567-1" aria-describedby="uaepass-hint"
              onChange={(e) => setEmiratesId(e.target.value)} />
          </label>
          <p id="uaepass-hint" className={s.hint}>{say("idHint")}</p>
          <label className={s.field}>
            <span className={s.label}>{say("personLabel")}</span>
            <select className={s.input} value={personId}
              onChange={(e) => setPersonId(e.target.value)}>
              {people.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>))}
            </select>
          </label>
          {error !== null && (
            <p className={s.error} role="alert">{error}</p>)}
          <div className={s.actions}>
            <Button type="submit" variant="primary" size="l">
              {say("submit")}</Button>
            <Button type="button" variant="quiet" size="l"
              onClick={() => setOpen(false)}>{say("cancel")}</Button>
          </div>
        </form>
      )}
    </section>
  );
}
