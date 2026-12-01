import { useState, type FormEvent } from "react";
import {
  checkAddress,
  wouldLockOut,
} from "../../../../../packages/api/src/security/ip-allowlist";
import { isValidCidr } from "../../../../../packages/api/src/security/cidr";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import type { EnCatalog } from "../../i18n/en";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../../ui/Button";
import { PageHead } from "../../ui/templates";
import access from "../access/access.module.css";
import {
  canSaveSignIn,
  SIGNIN_DEMO_INSIDE,
  SIGNIN_DEMO_OUTSIDE,
  SIGNIN_MAX_ENTRIES,
} from "./ip-state";
import s from "./ip.module.css";

type Vars = Record<string, string>;
type SignInStringKey = keyof EnCatalog["secIp"];

/**
 * The sign-in network list (demo). Whether the page is on is the Feature
 * switches setting (featureOn["ip-allow-list"]); the page says so and
 * links there. The draft is edited here; Save copies it to the list in
 * force, and the list's own on/off setting goes with it (signInSaved).
 * Each change is audited in the reducer's slice (ip-audit.ts). The
 * "Outside the list" check is a local demo control and changes nothing.
 */
export function IpAllowList() {
  const { state, dispatch } = useDemo();
  const { t } = useLocale();
  const say = (k: SignInStringKey, vars?: Vars): string =>
    t(`secIp.${k}`, vars);
  const [cidr, setCidr] = useState("");
  const [name, setName] = useState("");
  const [demo, setDemo] = useState(false);

  const draft = state.signInDraft;
  const saved = state.signInSaved;
  const cidrText = cidr.trim();
  const nameText = name.trim();
  const cidrOk = isValidCidr(cidrText);
  const nameOk = nameText.length >= 1 && nameText.length <= 60;
  const addable = cidrOk && nameOk && draft.entries.length < SIGNIN_MAX_ENTRIES;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const lockedOut = wouldLockOut(draft, SIGNIN_DEMO_INSIDE);
  const saveOk = canSaveSignIn(draft);
  const test = checkAddress(draft, SIGNIN_DEMO_INSIDE);
  const outside = checkAddress(saved, SIGNIN_DEMO_OUTSIDE);

  const add = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!addable) return;
    dispatch({ type: "signin-net-add", cidr: cidrText, label: nameText });
    setCidr("");
    setName("");
  };

  const testText = !draft.enabled ? say("testOff") : test.allowed
    ? say("testIn", { address: SIGNIN_DEMO_INSIDE,
      name: test.matchedLabel ?? "" })
    : say("testOut", { address: SIGNIN_DEMO_INSIDE });

  return (
    <>
      <PageHead title={say("title")} lede={say("lede")}
        back={{ label: say("back"), href: hrefOf("setup") }} />
      <div className={access.group}>
        <section aria-label={say("featureLink")}>
          <p className={s.quiet}>
            {say("featureStatus", { state: state.featureOn["ip-allow-list"]
              ? say("switchOn") : say("switchOff") })}</p>
          <p className={s.quiet}>{say("featureHelp")}</p>
          <p>
            <a className={buttonClass("secondary")}
              href={hrefOf("feature-switches")}>
              {say("featureLink")}</a>
          </p>
        </section>

        <section aria-labelledby="signin-net-switch-title">
          <h2 id="signin-net-switch-title" className={access.blockTitle}>
            {say("switchLabel")}
          </h2>
          <ul className={access.panel}>
            <li className={access.item}>
              <div className={access.itemMain}>
                <button type="button" role="switch"
                  className={s.switch}
                  aria-checked={draft.enabled}
                  aria-label={say("switchLabel")}
                  onClick={() => dispatch({ type: "signin-net-toggle",
                    enabled: !draft.enabled })}>
                  {draft.enabled ? say("switchOn") : say("switchOff")}
                </button>
              </div>
              <p className={s.quiet}>{say("switchNote")}</p>
            </li>
          </ul>
        </section>

        <section aria-labelledby="signin-net-list-title">
          <h2 id="signin-net-list-title" className={access.blockTitle}>
            {say("listTitle")}
          </h2>
          {draft.entries.length === 0 ? (
            <p className={s.quiet}>{say("empty")}</p>
          ) : (
            <ul className={access.panel}>
              {draft.entries.map((r) => (
                <li key={r.id} className={access.item}>
                  <div className={access.itemMain}>
                    <span>{r.label}</span>
                    <small className={s.mono}>{r.cidr}</small>
                  </div>
                  <button type="button" className={s.button}
                    aria-label={say("removeNamed", { name: r.label })}
                    onClick={() => dispatch({ type: "signin-net-remove",
                      id: r.id, label: r.label })}>
                    {say("removeNamed", { name: "" }).trim()}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="signin-net-add-title">
          <h2 id="signin-net-add-title" className={access.blockTitle}>
            {say("addTitle")}
          </h2>
          <form className={s.form} onSubmit={add}>
            <label className={s.field}>
              {say("rangeLabel")}
              <input className={s.input} dir="ltr" value={cidr}
                inputMode="text" autoComplete="off"
                onChange={(e) => setCidr(e.target.value)} />
            </label>
            {cidrText !== "" && !cidrOk && (
              <p role="alert" className={s.alert}>{say("badRange")}</p>
            )}
            <label className={s.field}>
              {say("nameLabel")}
              <input className={s.input} value={name}
                maxLength={80}
                onChange={(e) => setName(e.target.value)} />
            </label>
            {nameText.length > 60 && (
              <p role="alert" className={s.alert}>{say("badName")}</p>
            )}
            <div className={s.row}>
              <button type="submit" className={buttonClass("secondary")}
                disabled={!addable}>
                {say("add")}
              </button>
            </div>
          </form>
        </section>

        <section aria-labelledby="signin-net-test-title">
          <h2 id="signin-net-test-title" className={access.blockTitle}>
            {say("testTitle")}
          </h2>
          <p className={s.quiet}>{testText}</p>
        </section>

        <section aria-labelledby="signin-net-save-title">
          <h2 id="signin-net-save-title" className={access.blockTitle}>
            {say("save")}
          </h2>
          {lockedOut && (
            <p role="alert" className={s.alert}>
              {say("lockOut", { address: SIGNIN_DEMO_INSIDE })}
            </p>
          )}
          {!lockedOut && !saveOk && (
            <p role="alert" className={s.alert}>{say("needNetwork")}</p>
          )}
          <div className={s.row}>
            <button type="button" className={buttonClass("primary")}
              disabled={!saveOk || !dirty}
              onClick={() => dispatch({ type: "signin-net-save" })}>
              {say("save")}
            </button>
            <button type="button" className={buttonClass("quiet")}
              disabled={!dirty}
              onClick={() => dispatch({ type: "signin-net-discard" })}>
              {say("discard")}
            </button>
          </div>
          <p className={s.quiet}>{say("changes")}</p>
        </section>

        <section aria-labelledby="signin-net-demo-title">
          <h2 id="signin-net-demo-title" className={access.blockTitle}>
            <span className={s.badge}>{say("demoLabel")}</span>
          </h2>
          <div className={s.row}>
            <button type="button" role="switch" className={s.switch}
              aria-checked={demo}
              onClick={() => setDemo(!demo)}>
              {say("demoToggle")}
            </button>
          </div>
          {demo && (
            <div className={access.panel}
              aria-labelledby="signin-net-out-title">
              <div className={s.form}>
                <h3 id="signin-net-out-title" className={access.blockTitle}>
                  {say("outsideTitle")}
                </h3>
                <p className={s.quiet}>
                  {say("demoNote", { address: SIGNIN_DEMO_OUTSIDE })}
                </p>
                {outside.allowed ? (
                  <p className={s.quiet}>{say("allowedNow")}</p>
                ) : (
                  <p role="alert" className={s.alert}>{say("refused")}</p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
