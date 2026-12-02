import { Guide, PageHead } from "../../ui/templates";
import { Banner, useEmailView } from "./common";
import { demoMailbox } from "./channel";
import { COPY } from "./copy";
import { prefOf } from "./state";
import { isEssential, unsubscribeOffered, type EmailKind }
  from "./templates";
import { linkOf } from "./channel";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { digestHidden, noticesOn } from "../gate";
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
  const { dispatch, by } = v;
  const { t: tl } = useLocale();
  const notices = noticesOn();
  const pref = prefOf(ne, me);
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
            if (digestHidden(e.reason, noticesOn())) return null;
            const L = e.language;
            const own = e.employeeId === me;
            const kind = e.kind as EmailKind;
            const req = isEssential(kind);
            const off = own && pref.optIn[kind] === false;
            return (
              <Card key={e.seq} as="li" pad="md" container>
                <div className={s.mail} lang={L}
                  dir={L === "ar" ? "rtl" : "ltr"}>
                <p className={s.muted}>
                  {e.reference} · {COPY.mailTo[lang]}:{" "}
                  <span dir="ltr">{e.to}</span></p>
                <p className={s.subject}>{r.prepared.subject[L]}</p>
                <p className={s.body}>{r.prepared.body[L]}</p>
                {notices && (<>
                <p className={s.muted}>
                  <a href={linkOf(e.kind, e.params)}>
                    {tl("noticesDemo.openLink")}</a></p>
                {req ? (
                  <p className={s.muted}>
                    {tl("noticesDemo.requiredNote")}
                  </p>
                ) : (
                  <p className={s.muted}>
                    {tl("noticesDemo.footerOptional")}
                    {own && unsubscribeOffered(e.kind) && (off ? (
                      <span> {tl("noticesDemo.unsubscribed")}</span>
                    ) : (
                      <>{" "}<button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => dispatch({ type:
                          "notify-email-pref", by, employeeId: me,
                          change: { t: "unsubscribe", kind } })}>
                        {tl("noticesDemo.unsubscribe")}</button></>
                    ))}
                  </p>
                )}
                </>)}
                </div>
              </Card>
            );
          })}
        </ul>
      )}
    </div>
  );
}
