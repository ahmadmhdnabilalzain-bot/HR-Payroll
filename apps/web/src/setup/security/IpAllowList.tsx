import { useState, type FormEvent } from "react";
import {
  checkAddress,
  wouldLockOut,
} from "../../../../../packages/api/src/security/ip-allowlist";
import { isValidCidr } from "../../../../../packages/api/src/security/cidr";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../../ui/Button";
import { PageHead } from "../../ui/templates";
import access from "../access/access.module.css";
import {
  canSave,
  DEMO_INSIDE,
  DEMO_OUTSIDE,
  IP_MAX_ENTRIES,
} from "./ip-state";
import { IP_STRINGS, type IpStringKey } from "./ip-strings";
import s from "./ip.module.css";

type Vars = Record<string, string>;

function fill(text: string, vars: Vars = {}): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) => vars[name] ?? all);
}

/**
 * The sign-in network list (demo). The draft is edited here; Save copies
 * it to the list in force. Each change is audited in the reducer's slice
 * (ip-audit.ts). The "Outside the list" check is a local demo control and
 * changes nothing.
 */
export function IpAllowList() {
  const { state, dispatch } = useDemo();
  const { lang } = useLocale();
  const S = IP_STRINGS[lang];
  const say = (k: IpStringKey, vars?: Vars): string => fill(S[k], vars);
  const [cidr, setCidr] = useState("");
  const [name, setName] = useState("");
  const [demo, setDemo] = useState(false);

  const draft = state.ipDraft;
  const saved = state.ipSaved;
  const cidrText = cidr.trim();
  const nameText = name.trim();
  const cidrOk = isValidCidr(cidrText);
  const nameOk = nameText.length >= 1 && nameText.length <= 60;
  const addable = cidrOk && nameOk && draft.entries.length < IP_MAX_ENTRIES;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const lockedOut = wouldLockOut(draft, DEMO_INSIDE);
  const saveOk = canSave(draft);
  const test = checkAddress(draft, DEMO_INSIDE);
  const outside = checkAddress(saved, DEMO_OUTSIDE);

  const add = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!addable) return;
    dispatch({ type: "ip-add", cidr: cidrText, label: nameText });
    setCidr("");
    setName("");
  };

  const testText = !draft.enabled ? say("testOff") : test.allowed
    ? say("testIn", { address: DEMO_INSIDE,
      name: test.matchedLabel ?? "" })
    : say("testOut", { address: DEMO_INSIDE });

  return (
    <>
      <PageHead title={S.title} lede={S.lede}
        back={{ label: S.back, href: hrefOf("setup") }} />
      <div className={access.group}>
        <section aria-labelledby="ip-switch-title">
          <h2 id="ip-switch-title" className={access.blockTitle}>
            {S.switchLabel}
          </h2>
          <ul className={access.panel}>
            <li className={access.item}>
              <div className={access.itemMain}>
                <button type="button" role="switch"
                  className={s.switch}
                  aria-checked={draft.enabled}
                  aria-label={S.switchLabel}
                  onClick={() => dispatch({ type: "ip-toggle",
                    enabled: !draft.enabled })}>
                  {draft.enabled ? S.switchOn : S.switchOff}
                </button>
              </div>
              <p className={s.quiet}>{S.switchNote}</p>
            </li>
          </ul>
        </section>

        <section aria-labelledby="ip-list-title">
          <h2 id="ip-list-title" className={access.blockTitle}>
            {S.listTitle}
          </h2>
          {draft.entries.length === 0 ? (
            <p className={s.quiet}>{S.empty}</p>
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
                    onClick={() => dispatch({ type: "ip-remove",
                      id: r.id, label: r.label })}>
                    {S.removeNamed.replace("{name}", "").trim()}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="ip-add-title">
          <h2 id="ip-add-title" className={access.blockTitle}>
            {S.addTitle}
          </h2>
          <form className={s.form} onSubmit={add}>
            <label className={s.field}>
              {S.rangeLabel}
              <input className={s.input} dir="ltr" value={cidr}
                inputMode="text" autoComplete="off"
                onChange={(e) => setCidr(e.target.value)} />
            </label>
            {cidrText !== "" && !cidrOk && (
              <p role="alert" className={s.alert}>{S.badRange}</p>
            )}
            <label className={s.field}>
              {S.nameLabel}
              <input className={s.input} value={name}
                maxLength={80}
                onChange={(e) => setName(e.target.value)} />
            </label>
            {nameText.length > 60 && (
              <p role="alert" className={s.alert}>{S.badName}</p>
            )}
            <div className={s.row}>
              <button type="submit" className={buttonClass("secondary")}
                disabled={!addable}>
                {S.add}
              </button>
            </div>
          </form>
        </section>

        <section aria-labelledby="ip-test-title">
          <h2 id="ip-test-title" className={access.blockTitle}>
            {S.testTitle}
          </h2>
          <p className={s.quiet}>{testText}</p>
        </section>

        <section aria-labelledby="ip-save-title">
          <h2 id="ip-save-title" className={access.blockTitle}>
            {S.save}
          </h2>
          {lockedOut && (
            <p role="alert" className={s.alert}>
              {say("lockOut", { address: DEMO_INSIDE })}
            </p>
          )}
          {!lockedOut && !saveOk && (
            <p role="alert" className={s.alert}>{S.needNetwork}</p>
          )}
          <div className={s.row}>
            <button type="button" className={buttonClass("primary")}
              disabled={!saveOk || !dirty}
              onClick={() => dispatch({ type: "ip-save" })}>
              {S.save}
            </button>
            <button type="button" className={buttonClass("quiet")}
              disabled={!dirty}
              onClick={() => dispatch({ type: "ip-discard" })}>
              {S.discard}
            </button>
          </div>
          <p className={s.quiet}>{S.changes}</p>
        </section>

        <section aria-labelledby="ip-demo-title">
          <h2 id="ip-demo-title" className={access.blockTitle}>
            <span className={s.badge}>{S.demoLabel}</span>
          </h2>
          <div className={s.row}>
            <button type="button" role="switch" className={s.switch}
              aria-checked={demo}
              onClick={() => setDemo(!demo)}>
              {S.demoToggle}
            </button>
          </div>
          {demo && (
            <div className={access.panel} aria-labelledby="ip-out-title">
              <div className={s.form}>
                <h3 id="ip-out-title" className={access.blockTitle}>
                  {S.outsideTitle}
                </h3>
                <p className={s.quiet}>
                  {say("demoNote", { address: DEMO_OUTSIDE })}
                </p>
                {outside.allowed ? (
                  <p className={s.quiet}>{S.allowedNow}</p>
                ) : (
                  <p role="alert" className={s.alert}>{S.refused}</p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
