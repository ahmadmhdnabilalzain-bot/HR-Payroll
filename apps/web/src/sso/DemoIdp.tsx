import { SSO_DEMO_CLIENT_ID, SSO_DEMO_ISSUER } from "../demo/data/sso-demo";
import { signInStaff, type SignedIn } from "../demo/sign-in";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import { decide, demoToken, idpAccounts, newSsoNonce } from "./flow";
import { ACCOUNT_KEY, REASON_KEY } from "./labels";
import type { SsoOrigin } from "./state";
import s from "./sso.module.css";

/**
 * The demo identity provider, drawn only while a sign-in test from this
 * origin is open. The person picks a fictional account and returns; the
 * decision is the pure `decide` in flow.ts. A refused attempt never
 * signs anyone in. A sign-in from the sign-in screen hands the mapped
 * person to `onAccept`, which runs the one sign-in gate (shell/
 * sign-in-gate.ts); a test from the Setup page signs nobody in.
 */
export function DemoIdp(p: { origin: SsoOrigin;
  onAccept?(who: SignedIn): void }) {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const flow = state.sso.flow;
  if (flow === null || flow.origin !== p.origin) return null;
  const staff = signInStaff(data).map((id) => ({ id,
    email: data.people.person(id)?.email ?? "" }));
  const { accounts, directory } = idpAccounts(staff);
  const picked = accounts.find((a) => a.id === flow.account);
  const result = flow.result;
  const back = (): void => {
    if (picked === undefined) return;
    // The state the provider sends back: the demo echoes what the test
    // stored. decide() compares it with the stored value, which the
    // reducer clears once this result is recorded.
    const decision = decide({ account: picked, returned: flow.nonce,
      expected: flow.nonce,
      token: demoToken(picked, SSO_DEMO_ISSUER, SSO_DEMO_CLIENT_ID),
      issuer: state.sso.setting.issuer, claim: state.sso.setting.claim,
      audience: SSO_DEMO_CLIENT_ID, domains: state.sso.setting.domains,
      directory });
    dispatch({ type: "sso-result", account: picked.id, origin: p.origin,
      decision, on: data.payCalendar().asOf });
    if (decision.ok && p.origin === "sign-in") {
      dispatch({ type: "sso-cancel" });
      p.onAccept?.({ role: "employee", meId: decision.personId });
    }
  };
  return (
    <Card as="section" variant="flat" container pad="md"
      labelledBy="sso-idp-title">
      <div className={s.body}>
        <SectionHeader level={3} id="sso-idp-title"
          title={t("sso.idpTitle")} />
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
                    <small dir="ltr" className={s.accountMail}>
                      {a.email}</small>
                  </button>
                </li>
              ))}
            </ul>
            <div className={s.row}>
              <Button variant="primary" disabled={picked === undefined}
                onClick={back}>{t("sso.idpReturn")}</Button>
              <Button variant="quiet"
                onClick={() => dispatch({ type: "sso-cancel" })}>
                {t("sso.idpCancel")}</Button>
            </div>
          </>
        ) : (
          <>
            <Card as="div" variant="tinted"
              tone={result.ok ? "positive" : "critical"} pad="sm"
              informational>
              <p role="status" className={s.status}>
                {result.ok ? t("sso.resultOk")
                  : t("sso.resultRefused", { reason: result.reason === null
                    ? "" : t(REASON_KEY[result.reason]) })}</p>
            </Card>
            {p.origin === "setup" && <p className={s.muted}>
              {t("sso.testNote")}</p>}
            <div className={s.row}>
              <Button variant="secondary"
                onClick={() => dispatch({ type: "sso-start",
                  origin: p.origin, nonce: newSsoNonce() })}>
                {t("sso.again")}</Button>
              <Button variant="quiet"
                onClick={() => dispatch({ type: "sso-cancel" })}>
                {t("sso.close")}</Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
