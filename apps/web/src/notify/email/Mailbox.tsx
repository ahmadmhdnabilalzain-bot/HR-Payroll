import { Guide, PageHead } from "../../ui/templates";
import { Banner, useEmailView } from "./common";
import { demoMailbox } from "./channel";
import { COPY } from "./copy";
import s from "./email.module.css";

const channel = demoMailbox();

/**
 * `#/notify-email/mailbox`: delivered mail drawn from the template as
 * it would arrive. HR and the General manager see the whole box; every
 * other seat sees only its own.
 */
export function Mailbox() {
  const v = useEmailView();
  const { ne, lang, t, me, state } = v;
  const all = state.role === "hr" || state.role === "gm";
  const rows = ne.log.filter((e) => e.state === "delivered" &&
    (all || e.employeeId === me));
  return (
    <div className={s.page}>
      <PageHead title={t("mailTitle")} lede={t("mailLede")} />
      <Banner />
      {rows.length === 0 ? (
        <Guide title={t("mailEmpty")} why={t("mailWhy")}
          steps={[t("mailS1"), t("mailS2"), t("mailS3")]} />) : (
        <ul className={s.mails}>
          {rows.map((e) => {
            const r = channel.prepare({ kind: e.kind, to: e.to,
              params: e.params, language: e.language, seq: e.seq });
            if (!r.ok) return null;
            const L = e.language;
            return (
              <li key={e.seq} className={s.mail} lang={L}
                dir={L === "ar" ? "rtl" : "ltr"}>
                <p className={s.muted}>{e.reference} · {COPY.mailTo[lang]}:{" "}
                  <span dir="ltr">{e.to}</span></p>
                <p className={s.subject}>{r.prepared.subject[L]}</p>
                <p className={s.body}>{r.prepared.body[L]}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
