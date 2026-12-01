import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { uaepassStrings } from "../../shell/uaepass-strings";
import { dispatchUaePass, useUaePass } from "../../shell/uaepass-state";
import { PageHead } from "../../ui/templates";
import s from "./UaePassSetup.module.css";

/**
 * Setup: the UAE Pass demo switch, off by default. Turning it on shows
 * the Sign in with UAE Pass (Demo connector) button on the sign-in screen.
 */
export function UaePassSetup() {
  const { lang } = useLocale();
  const { data } = useDemo();
  const u = uaepassStrings[lang];
  const state = useUaePass();
  const flip = (): void => {
    dispatchUaePass({ type: "set-enabled", enabled: !state.enabled,
      on: data.people.asOf });
  };
  return (
    <main className={s.page}>
      <PageHead title={u.setupTitle} lede={u.setupLede}
        back={{ label: u.backLabel, href: "#/setup" }} />
      <section className={s.card}>
        <p className={s.note}>{u.demoNote}</p>
        <button type="button" role="switch" className={s.switch}
          aria-checked={state.enabled} onClick={flip}>
          <span className={s.switchLabel}>{u.switchLabel}</span>
          <span className={s.value}>{state.enabled ? u.on : u.off}</span>
        </button>
        <p className={s.status} aria-live="polite">
          {state.enabled ? u.shown : u.hidden}</p>
      </section>
    </main>
  );
}
