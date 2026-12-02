import { useState } from "react";
import type { DemoData } from "../demo/data/types";
import { leaversToSignIn, type SignedIn } from "../demo/sign-in";
import { useDemo } from "../demo/state";
import type { EnCatalog } from "../i18n/en";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card } from "../ui/kit";
import type { GateOutcome } from "./sign-in-policy";
import {
  DEMO_UAEPASS_ID,
  emiratesIdHash,
  personForIdentity,
} from "./uaepass-state";
import s from "./UaePassSignIn.module.css";

type Key = keyof EnCatalog["secUaePass"];

/**
 * The demo connector's UAE Pass sign-in. Shown only while the Feature
 * switches setting for UAE Pass is on, and not while single sign-on is
 * required. The demo identity provider returns one fictional identity;
 * the person is the one linked to its full ID (a hash). Nobody picks a
 * person here. An unlinked ID, a leaver and a refused gate all get the
 * same plain message, so the page does not say which part failed.
 */
export function UaePassSignIn(p: { data: DemoData; locked: boolean;
  enter(who: SignedIn): GateOutcome }) {
  const { t } = useLocale();
  const say = (key: Key) => t(`secUaePass.${key}`);
  const { state } = useDemo();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!state.featureOn["uae-pass"] || p.locked) return null;
  const sign = async (): Promise<void> => {
    setError(null);
    const hash = await emiratesIdHash(DEMO_UAEPASS_ID);
    if (hash === null) return setError(say("errUnavailable"));
    const personId = personForIdentity(state.uaePass, hash,
      leaversToSignIn(p.data));
    const out = personId === null ? null
      : p.enter({ role: "employee", meId: personId });
    if (out === null || out.kind === "refused") {
      setError(say("errNoMatch"));
    }
  };
  return (
    <Card as="section" ariaLabel={say("buttonLabel")} pad="md"
      className={s.wrap}>
      <Button variant="secondary" size="l"
        aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {say("buttonLabel")}
      </Button>
      <p className={s.note}>{say("demoNote")}</p>
      {open && (
        <div className={s.form}>
          <h3 className={s.title}>{say("panelTitle")}</h3>
          <p className={s.hint}>{say("panelLede")}</p>
          {error !== null && (
            <p className={s.error} role="alert">{error}</p>)}
          <div className={s.actions}>
            <Button type="button" variant="primary" size="l"
              onClick={() => { void sign(); }}>{say("submit")}</Button>
            <Button type="button" variant="quiet" size="l"
              onClick={() => setOpen(false)}>{say("cancel")}</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
