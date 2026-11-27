import { useRef } from "react";
import { PRODUCT_NAME } from "../brand";
import { useSignIn } from "../demo/actions";
import { otherStaff, personaOf, type SignedIn } from "../demo/sign-in";
import { useDemo, type Role } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { ROLE_KEY, ROLES } from "./RoleMenu";
import { Wordmark } from "./Wordmark";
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
  const { data } = useDemo();
  const signIn = useSignIn();
  const link = useRef(!atHome(location.hash));
  const pick = (who: SignedIn) => (): void => {
    signIn(who);
    p.onSignedIn(who.role);
  };
  const card = (id: string, role: Role, who: SignedIn, i: number) => {
    const e = data.people.person(id);
    if (e === null) return null;
    const roleWord = t(ROLE_KEY[role]);
    return (
      <li key={id} className={s.item} style={{ "--i": i } as object}>
        <button type="button" className={s.card} onClick={pick(who)}
          aria-label={t("shell.signInAs", { name: e.name[lang],
            role: roleWord })}>
          <Avatar id={e.id} name={e.name.en} size="md" />
          <span className={s.text}>
            <span className={s.name}>{e.name[lang]}</span>
            <span className={s.job}>{e.role[lang]}</span>
            <span className={s.tags}>
              <span className={s.chip}>
                {t("shell.grade", { grade: String(e.grade) })}</span>
              <span className={s.roleWord}>{roleWord}</span>
            </span>
          </span>
          <Icon name="chevronEnd" size={18} />
        </button>
      </li>
    );
  };
  const staff = otherStaff(data);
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
      </div>
    </main>
  );
}
