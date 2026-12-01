import { useSignIn } from "../demo/actions";
import { signInStaff } from "../demo/sign-in";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { decide, idpAccounts } from "./flow";
import { ACCOUNT_KEY, REASON_KEY } from "./labels";
import type { SsoOrigin } from "./state";
import s from "./sso.module.css";

/**
 * The demo identity provider, drawn only while a sign-in test from this
 * origin is open. The person picks a fictional account and returns; the
 * decision is the pure `decide` in flow.ts. A refused attempt never
 * signs anyone in. A sign-in from the sign-in screen signs in the
 * mapped person; a test from the Setup page signs nobody in.
 */
export function DemoIdp(p: { origin: SsoOrigin }) {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const signIn = useSignIn();
  const flow = state.sso.flow;
  if (flow === null || flow.origin !== p.origin) return null;
  const staff = signInStaff(data).map((id) => ({ id,
    email: data.people.person(id)?.email ?? "" }));
  const { accounts, directory } = idpAccounts(staff);
  const picked = accounts.find((a) => a.id === flow.account);
  const result = flow.result;
  const back = (): void => {
    if (picked === undefined) return;
    const decision = decide({ account: picked, returned: flow.nonce,
      expected: flow.nonce, domains: state.sso.setting.domains,
      directory });
    dispatch({ type: "sso-result", account: picked.id, origin: p.origin,
      decision, on: data.payCalendar().asOf });
    if (decision.ok && p.origin === "sign-in") {
      dispatch({ type: "sso-cancel" });
      signIn({ role: "employee", meId: decision.personId });
    }
  };
  return (
    <section className={s.idp} aria-labelledby="sso-idp-title">
      <h3 id="sso-idp-title" className={s.idpTitle}>
        {t("sso.idpTitle")}</h3>
      <p className={s.muted}>{t("sso.idpLede")}</p>
      {result === null ? (
        <>
          <ul className={s.accounts}>
            {accounts.map((a) => (
              <li key={a.id}>
                <button type="button" className={s.account}
                  aria-pressed={flow.account === a.id}
                  onClick={() => dispatch({ type: "sso-pick",
                    account: a.id })}>
                  <span>{t(ACCOUNT_KEY[a.id])}</span>
                  <small dir="ltr">{a.email}</small>
                </button>
              </li>
            ))}
          </ul>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary} ${s.tap}`}
              disabled={picked === undefined} onClick={back}>
              {t("sso.idpReturn")}</button>
            <button type="button" className={`${b.btn} ${b.quiet} ${s.tap}`}
              onClick={() => dispatch({ type: "sso-cancel" })}>
              {t("sso.idpCancel")}</button>
          </div>
        </>
      ) : (
        <>
          <p role="status" className={s.status}>
            {result.ok ? t("sso.resultOk")
              : t("sso.resultRefused", { reason: result.reason === null
                ? "" : t(REASON_KEY[result.reason]) })}</p>
          {p.origin === "setup" && <p className={s.muted}>
            {t("sso.testNote")}</p>}
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary} ${s.tap}`}
              onClick={() => dispatch({ type: "sso-start",
                origin: p.origin })}>{t("sso.again")}</button>
            <button type="button" className={`${b.btn} ${b.quiet} ${s.tap}`}
              onClick={() => dispatch({ type: "sso-cancel" })}>
              {t("sso.close")}</button>
          </div>
        </>
      )}
    </section>
  );
}
