import { useLocale } from "../../i18n/LocaleProvider";
import { useDemo } from "../../demo/state";
import { PageHead } from "../../ui/templates";
import s from "./SmsCodeSetup.module.css";

/** Who may change the sign-in switches: IT owns them, with HR and GM. */
export const SIGN_IN_EDITORS = ["it"] as const;

/**
 * `#/setup/security/sign-in-code`: the company switch for the mobile-code
 * step at sign-in. Off by default, kept in the demo store (signInCode).
 * Everyone else reads the state.
 */
export function SmsCodeSetup() {
  const { t } = useLocale();
  const { state, dispatch } = useDemo();
  const on = state.signInCode.enabled;
  const canEdit = (SIGN_IN_EDITORS as readonly string[])
    .includes(state.role);
  const toggle = () => {
    if (!canEdit) return;
    dispatch({ type: "signin-code-switch", enabled: !on });
  };
  return (
    <div className={s.page}>
      <PageHead title={t("secSignCode.setupTitle")}
        lede={t("secSignCode.setupLede")} />
      <section aria-labelledby="sms-setup-head" className={s.card}>
        <h2 id="sms-setup-head" className={s.head}>
          {t("secSignCode.setupHead")}</h2>
        <div className={s.row}>
          <button type="button" role="switch" className={s.switch}
            aria-checked={on} aria-label={t("secSignCode.setupSwitch")}
            disabled={!canEdit} onClick={toggle}>
            {t("secSignCode.setupSwitch")}: {t(on
              ? "secSignCode.setupOn" : "secSignCode.setupOff")}
          </button>
        </div>
        <p className={s.muted}>{t("secSignCode.setupNote")}</p>
        {!canEdit && (
          <p className={s.muted}>{t("secSignCode.setupReadOnly")}</p>)}
      </section>
    </div>
  );
}
