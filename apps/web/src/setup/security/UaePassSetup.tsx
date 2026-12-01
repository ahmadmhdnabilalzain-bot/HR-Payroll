import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { PageHead } from "../../ui/templates";
import { SIGN_IN_EDITORS } from "./SmsCodeSetup";
import s from "./UaePassSetup.module.css";

/**
 * `#/setup/security/uae-pass`: the UAE Pass demo switch, off by default.
 * Turning it on shows the Sign in with UAE Pass (Demo connector) button
 * on the sign-in screen. The switch is kept in the demo store (uaePass).
 */
export function UaePassSetup() {
  const { t } = useLocale();
  const { state, dispatch } = useDemo();
  const on = state.uaePass.enabled;
  const canEdit = (SIGN_IN_EDITORS as readonly string[])
    .includes(state.role);
  const say = (key: Parameters<typeof t>[0]) => t(key);
  const flip = (): void => {
    if (!canEdit) return;
    dispatch({ type: "uaepass-switch", enabled: !on });
  };
  return (
    <main className={s.page}>
      <PageHead title={say("secUaePass.setupTitle")}
        lede={say("secUaePass.setupLede")}
        back={{ label: say("secUaePass.backLabel"), href: "#/setup" }} />
      <section className={s.card}>
        <p className={s.note}>{say("secUaePass.demoNote")}</p>
        <button type="button" role="switch" className={s.switch}
          aria-checked={on} disabled={!canEdit} onClick={flip}>
          <span className={s.switchLabel}>
            {say("secUaePass.switchLabel")}</span>
          <span className={s.value}>
            {on ? say("secUaePass.on") : say("secUaePass.off")}</span>
        </button>
        <p className={s.status} aria-live="polite">
          {on ? say("secUaePass.shown") : say("secUaePass.hidden")}</p>
        {!canEdit && (
          <p className={s.note}>{say("secUaePass.setupReadOnly")}</p>)}
      </section>
    </main>
  );
}
