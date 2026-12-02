import { useRef, useState } from "react";
import { PRODUCT_NAME } from "../brand";
import { seatHolders, seatRole } from "../demo/seats";
import { CHAIRMAN, leaversToSignIn, otherStaff, personaOf, type SignedIn }
  from "../demo/sign-in";
import { seatWords } from "../nav/seats";
import { useDemo, type Role } from "../demo/state";
import { DemoIdp } from "../sso/DemoIdp";
import { newSsoNonce } from "../sso/flow";
import { ssoSignInShown } from "../sso/gate";
import { useLocale } from "../i18n/LocaleProvider";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { Card, SectionHeader } from "../ui/kit";
import { ROLE_KEY, ROLES } from "./RoleMenu";
import { SmsCodeStep } from "./SmsCodeStep";
import { useSignInGate } from "./sign-in-gate";
import type { GateOutcome, SignInMethod } from "./sign-in-policy";
import { UaePassSignIn } from "./UaePassSignIn";
import { Wordmark } from "./Wordmark";
import b from "../ui/button.module.css";
import s from "./SignIn.module.css";

/** Home, or a link with no page: nothing to send the person on to. */
const atHome = (hash: string): boolean => /^(#\/?(home\/?)?)?$/.test(hash);

/**
 * The first screen: who is using the demo. No password; picking a
 * person sets the role and the identity (demo/sign-in.ts). A deep link
 * waits underneath: the hash is left alone, so the page it names opens
 * once someone is signed in (or says whose page it is).
 */
export function SignIn(p: { onSignedIn(role: Role): void }) {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const gate = useSignInGate();
  const sso = state.sso.setting;
  const shown = ssoSignInShown(sso);
  /** Required sign-in: only the break-glass account is offered. */
  const locked = (id: string): boolean => gate.rules.lock &&
    id !== gate.rules.breakGlassId;
  const link = useRef(!atHome(location.hash));
  // The one sign-in step for every method: the gate (sign-in-policy.ts)
  // applies the lock, then the mobile-code step, then records the sign-in.
  const [pending, setPending] = useState<{ method: SignInMethod;
    who: SignedIn } | null>(null);
  const enter = (method: SignInMethod, who: SignedIn,
    verified = false): GateOutcome => {
    const out = gate.enter(method, who, verified);
    if (out.kind === "code-step") {
      setPending({ method, who });
    } else {
      setPending(null);
      if (out.kind === "signed-in" && who.readOnly !== true) {
        p.onSignedIn(who.role);
      }
    }
    return out;
  };
  const pick = (who: SignedIn) => (): void => {
    enter("face", who);
  };
  const card = (id: string, role: Role, who: SignedIn, i: number,
    word?: string) => {
    const e = data.people.person(id);
    if (e === null || locked(id)) return null;
    return face({ id: e.id, name: e.name[lang], nameEn: e.name.en,
      job: e.role[lang], grade: t("shell.grade", { grade: String(e.grade) }),
      role: word ?? t(ROLE_KEY[role]) }, who, i);
  };
  const face = (f: { id: string; name: string; nameEn: string;
    job: string; grade: string | null; role: string }, who: SignedIn,
  i: number) => (
    <Card key={f.id} as="li" pad="none" rise={i}>
      <button type="button" className={s.card} onClick={pick(who)}>
        <Avatar id={f.id} name={f.nameEn} size="md" />
        <span className={s.text}>
          <span className={s.name}>
            <span className="visually-hidden">
              {t("shell.signInAs")} </span>
            {f.name}<span className="visually-hidden">, </span></span>
          <span className={s.job}>{f.job}
            <span className="visually-hidden">, </span></span>
          <span className={s.tags}>
            {f.grade !== null && <span className={s.chip}>{f.grade}</span>}
            {f.role !== f.job && (
              <span className={s.roleWord}>{f.role}</span>)}
          </span>
        </span>
        <Icon name="chevronEnd" size={18} />
      </button>
    </Card>
  );
  const staff = otherStaff(data).filter((id) => !(id in seatHolders(data)));
  const leaving = leaversToSignIn(data);
  const seats = Object.entries(seatHolders(data));
  if (pending !== null) {
    const { method, who } = pending;
    return (
      <main className={s.page}>
        <div className={s.inner}>
          <SmsCodeStep onVerified={() => enter(method, who, true)}
            onBack={() => setPending(null)} />
        </div>
      </main>
    );
  }
  return (
    <main className={s.page}>
      <div className={s.inner}>
        <div className={s.brand}>
          <Wordmark label={PRODUCT_NAME[lang]} height={20} />
        </div>
        <h1 className={s.title}>
          {t("shell.signInTitle", { company: data.companyName[lang] })}</h1>
        <p className={s.lede}>{t("shell.signInLede")}</p>
        <p className={s.note} role="note">
          <Icon name="info" size={16} />{t("shell.signInNote")}
          {link.current && <> {t("shell.signInLink")}</>}
        </p>
        <UaePassSignIn data={data} locked={gate.rules.lock}
          enter={(who) => enter("uae-pass", who)} />
        {shown && (<>
          <SectionHeader level={2} className={s.head}
            title={t("sso.signInHead")} />
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => dispatch({ type: "sso-start",
              origin: "sign-in", nonce: newSsoNonce() })}>
            {t("sso.signInButton")}</button>
          <DemoIdp origin="sign-in"
            onAccept={(who) => { enter("sso", who); }} />
        </>)}
        <SectionHeader level={2} className={s.head}
          title={t("shell.signInMain")} />
        <ul className={s.list}>
          {ROLES.map((r, i) => card(personaOf(data, r), r,
            { role: r, meId: null }, i))}
        </ul>
        <SectionHeader level={2} className={s.head}
          title={t("shell.signInOthers")} />
        <ul className={s.list}>
          {staff.map((id, i) => card(id, "employee",
            { role: "employee", meId: id }, ROLES.length + i))}
        </ul>
        {leaving.length > 0 && (
          <>
            <SectionHeader level={2} className={s.head}
              title={t("shell.signInLeaving")} />
            <p className={s.lede}>{t("shell.signInLeavingLede")}</p>
            <ul className={s.list}>
              {leaving.map((id, i) => card(id, "employee",
                { role: "employee", meId: id }, ROLES.length + staff.length
                  + i))}
            </ul>
          </>)}
        <SectionHeader level={2} className={s.head}
          title={t("shell.signInSeats")} />
        <p className={s.lede}>{t("shell.signInSeatsLede")}</p>
        <ul className={s.list}>
          {seats.map(([id, grants], i) => card(id, seatRole(grants),
            { role: seatRole(grants), meId: id, grants },
            ROLES.length + staff.length + i, seatWords(grants, lang)))}
        </ul>
        <SectionHeader level={2} className={s.head}
          title={t("shell.signInBoard")} />
        <ul className={s.list}>
          {!locked(CHAIRMAN.word) && face({ id: CHAIRMAN.word,
            name: CHAIRMAN.name[lang], nameEn: CHAIRMAN.name.en,
            job: CHAIRMAN.job[lang], grade: null,
            role: t("shell.readOnly") }, { role: "gm", meId: null,
            readOnly: true, grants: ["chairman_readonly"] },
            ROLES.length + staff.length + seats.length)}
        </ul>
      </div>
    </main>
  );
}
