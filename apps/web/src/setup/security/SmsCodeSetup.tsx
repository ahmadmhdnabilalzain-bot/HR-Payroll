import { useLocale } from "../../i18n/LocaleProvider";
import { useDemo } from "../../demo/state";
import { PageHead } from "../../ui/templates";
import { smsText } from "../../shell/sms-strings";
import { readSmsEnabled, useSmsEnabled, writeSmsEnabled }
  from "../../shell/sms-settings";
import { smsAudit } from "../../shell/sms-state";
import { personFor } from "../../demo/time-off";
import s from "./SmsCodeSetup.module.css";

/**
 * `#/setup/security/sms-code`: the company switch for the mobile-code
 * step at sign-in. Off by default. Only HR and the General manager
 * may change it; everyone else reads the state.
 */
export function SmsCodeSetup() {
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const say = (key: Parameters<typeof smsText>[1]) => smsText(lang, key);
  const on = useSmsEnabled();
  const canEdit = state.role === "hr" || state.role === "gm";
  const toggle = () => {
    if (!canEdit) return;
    const next = !readSmsEnabled();
    writeSmsEnabled(next);
    // The audit line; the controller wires it into the demo trail.
    smsAudit({ kind: next ? "switch-on" : "switch-off" },
      data.employee(personFor(data, state.role)).name.en);
  };
  return (
    <div className={s.page}>
      <PageHead title={say("sms.setupTitle")} lede={say("sms.setupLede")} />
      <section aria-labelledby="sms-setup-head" className={s.card}>
        <h2 id="sms-setup-head" className={s.head}>
          {say("sms.setupHead")}</h2>
        <div className={s.row}>
          <button type="button" role="switch" className={s.switch}
            aria-checked={on} aria-label={say("sms.setupSwitch")}
            disabled={!canEdit} onClick={toggle}>
            {say("sms.setupSwitch")}: {say(on ? "sms.setupOn"
              : "sms.setupOff")}
          </button>
        </div>
        <p className={s.muted}>{say("sms.setupNote")}</p>
        {!canEdit && <p className={s.muted}>{say("sms.setupReadOnly")}</p>}
      </section>
    </div>
  );
}
