import { useRef, useState } from "react";
import { PRODUCT_NAME } from "../brand";
import { useSignIn } from "../demo/actions";
import { seatHolders, seatRole } from "../demo/seats";
import { CHAIRMAN, leaversToSignIn, otherStaff, personaOf, type SignedIn }
  from "../demo/sign-in";
import { seatWords } from "../nav/seats";
import { useDemo, type Role } from "../demo/state";
import { DemoIdp } from "../sso/DemoIdp";
import { ssoSignInShown } from "../sso/gate";
import { useLocale } from "../i18n/LocaleProvider";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { ROLE_KEY, ROLES } from "./RoleMenu";
import { SmsCodeStep } from "./SmsCodeStep";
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
  const signIn = useSignIn();
  const sso = state.sso.setting;
  /** Required sign-in: only the break-glass account is offered. */
  const shown = ssoSignInShown(sso);
  const locked = (id: string): boolean => shown && sso.require &&
    id !== sso.breakGlassId;
  const link = useRef(!atHome(location.hash));
  // The mobile-code step: only when its Feature switches setting is on.
  const smsOn = state.featureOn["sign-in-code"];
  const [pending, setPending] = useState<SignedIn | null>(null);
  const finish = (who: SignedIn): void => {
    signIn(who);
    if (who.readOnly !== true) p.onSignedIn(who.role);
  };
  const pick = (who: SignedIn) => (): void => {
    if (smsOn) {
      dispatch({ type: "signin-code-reset" });
      setPending(who);
      return;
    }
    finish(who);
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
    <li key={f.id} className={s.item} style={{ "--i": i } as object}>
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
    </li>
  );
  const staff = otherStaff(data).filter((id) => !(id in seatHolders(data)));
  const leaving = leaversToSignIn(data);
  const seats = Object.entries(seatHolders(data));
  if (pending !== null) {
    const who = pending;
    return (
      <main className={s.page}>
        <div className={s.inner}>
          <SmsCodeStep onVerified={() => finish(who)}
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
        <UaePassSignIn data={data} onSignedIn={p.onSignedIn} />
        {shown && (<>
          <h2 className={s.head}>{t("sso.signInHead")}</h2>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => dispatch({ type: "sso-start",
              origin: "sign-in" })}>{t("sso.signInButton")}</button>
          <DemoIdp origin="sign-in" />
        </>)}
        <h2 className={s.head}>{t("shell.signInMain")}</h2>
        <ul className={s.list}>
          {ROLES.map((r, i) => card(personaOf(data, r), r,
            { role: r, meId: null }, i))}
        </ul>
        <h2 className={s.head}>{t("shell.signInOthers")}</h2>
        <ul className={s.list}>
          {staff.map((id, i) => card(id, "employee",
            { role: "employee", meId: id }, ROLES.length + i))}
        </ul>
        {leaving.length > 0 && (
          <>
            <h2 className={s.head}>{t("shell.signInLeaving")}</h2>
            <p className={s.lede}>{t("shell.signInLeavingLede")}</p>
            <ul className={s.list}>
              {leaving.map((id, i) => card(id, "employee",
                { role: "employee", meId: id }, ROLES.length + staff.length
                  + i))}
            </ul>
          </>)}
        <h2 className={s.head}>{t("shell.signInSeats")}</h2>
        <p className={s.lede}>{t("shell.signInSeatsLede")}</p>
        <ul className={s.list}>
          {seats.map(([id, grants], i) => card(id, seatRole(grants),
            { role: seatRole(grants), meId: id, grants },
            ROLES.length + staff.length + i, seatWords(grants, lang)))}
        </ul>
        <h2 className={s.head}>{t("shell.signInBoard")}</h2>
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
