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
import { Button, buttonClass } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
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
      <div className={s.stack}>
        <Card as="section" container ariaLabel={say("featureLink")}>
          <p className={s.quiet}>
            {say("featureStatus", { state: state.featureOn["ip-allow-list"]
              ? say("switchOn") : say("switchOff") })}</p>
          <p className={s.quiet}>{say("featureHelp")}</p>
          <p>
            <a className={buttonClass("secondary")}
              href={hrefOf("feature-switches")}>
              {say("featureLink")}</a>
          </p>
        </Card>

        <Card as="section" container labelledBy="signin-net-switch-title">
          <SectionHeader level={2} id="signin-net-switch-title"
            title={say("switchLabel")} />
          <div className={s.row}>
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
        </Card>

        <Card as="section" container labelledBy="signin-net-list-title">
          <SectionHeader level={2} id="signin-net-list-title"
            title={say("listTitle")} />
          {draft.entries.length === 0 ? (
            <p className={s.quiet}>{say("empty")}</p>
          ) : (
            <ul className={s.list}>
              {draft.entries.map((r) => (
                <li key={r.id} className={s.item}>
                  <div className={s.entry}>
                    <span>{r.label}</span>
                    <small className={s.mono}>{r.cidr}</small>
                  </div>
                  <Button variant="secondary"
                    aria-label={say("removeNamed", { name: r.label })}
                    onClick={() => dispatch({ type: "signin-net-remove",
                      id: r.id, label: r.label })}>
                    {say("removeNamed", { name: "" }).trim()}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card as="section" container labelledBy="signin-net-add-title">
          <SectionHeader level={2} id="signin-net-add-title"
            title={say("addTitle")} />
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
              <Button type="submit" variant="secondary"
                disabled={!addable}>
                {say("add")}
              </Button>
            </div>
          </form>
        </Card>

        <Card as="section" informational labelledBy="signin-net-test-title">
          <SectionHeader level={2} id="signin-net-test-title"
            title={say("testTitle")} />
          <p className={s.quiet}>{testText}</p>
        </Card>

        <Card as="section" container labelledBy="signin-net-save-title">
          <SectionHeader level={2} id="signin-net-save-title"
            title={say("save")} />
          {lockedOut && (
            <p role="alert" className={s.alert}>
              {say("lockOut", { address: SIGNIN_DEMO_INSIDE })}
            </p>
          )}
          {!lockedOut && !saveOk && (
            <p role="alert" className={s.alert}>{say("needNetwork")}</p>
          )}
          <div className={s.row}>
            <Button variant="primary" disabled={!saveOk || !dirty}
              onClick={() => dispatch({ type: "signin-net-save" })}>
              {say("save")}
            </Button>
            <Button variant="quiet" disabled={!dirty}
              onClick={() => dispatch({ type: "signin-net-discard" })}>
              {say("discard")}
            </Button>
          </div>
          <p className={s.quiet}>{say("changes")}</p>
        </Card>

        <Card as="section" container labelledBy="signin-net-demo-title">
          <SectionHeader level={2} id="signin-net-demo-title"
            title={<span className={s.badge}>{say("demoLabel")}</span>} />
          <div className={s.row}>
            <button type="button" role="switch" className={s.switch}
              aria-checked={demo}
              onClick={() => setDemo(!demo)}>
              {say("demoToggle")}
            </button>
          </div>
          {demo && (
            <Card variant="flat" informational
              labelledBy="signin-net-out-title">
              <div className={s.stack}>
                <SectionHeader level={3} id="signin-net-out-title"
                  title={say("outsideTitle")} />
                <p className={s.quiet}>
                  {say("demoNote", { address: SIGNIN_DEMO_OUTSIDE })}
                </p>
                {outside.allowed ? (
                  <p className={s.quiet}>{say("allowedNow")}</p>
                ) : (
                  <p role="alert" className={s.alert}>{say("refused")}</p>
                )}
              </div>
            </Card>
          )}
        </Card>
      </div>
    </>
  );
}
