import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Sheet, PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { templateText, type LetterVars } from "./letter";
import { chainFor, rowsOf, startBlock } from "./model";
import { noticeFor } from "./notice";
import s from "./resign.module.css";

/**
 * `#/resign/new`: the resignation form. The last working day comes
 * from the notice rule (notice.ts), the letter is prepared with the
 * person's facts, Edit makes the wording editable and "Reset to
 * template" brings the prepared text back. Sending asks first and says
 * the last working day; the request goes to the manager, then HR.
 */
export function ResignForm() {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const who = data.people.person(me);
  const today = data.people.asOf;
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const back = { label: t("resign.listTitle"), href: hrefOf("resign") };
  const block = startBlock(data, state, me);
  const notice = noticeFor(data, me, today, t);
  if (who === null) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("resign.formTitle")} back={back} />
        <Card informational pad="md">
          <p role="status">{t("resign.noticeNoRecord")}</p>
        </Card>
        <PageFoot />
      </section>
    );
  }
  if (block !== null || !notice.ok) {
    const own = rowsOf(data, state).find((r) => r.employeeId === me);
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("resign.formTitle")} back={back} />
        <Card informational pad="md">
          <p role="status">{block ?? (notice.ok ? "" : notice.text)}</p>
        </Card>
        {block !== null && own !== undefined && (
          <p><a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("resign", own.id)}>{t("resign.openRecord")}</a></p>
        )}
        <PageFoot />
      </section>
    );
  }
  const chain = chainFor(data, me);
  const last = chain[chain.length - 1]!;
  const first = chain[0]!;
  const to = data.people.person(last.personId);
  const nameOf = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const vars: LetterVars = { date: formatDate(today, lang),
    to: to?.name[lang] ?? "", toRole: to?.role[lang] ?? "",
    company: data.companyName[lang], role: who.role[lang],
    name: who.name[lang], number: who.number, days: notice.noticeDays,
    lastDay: formatDate(notice.lastDay, lang), reason };
  const template = templateText(t, vars);
  const letter = typed ?? template;
  const edited = typed !== null;
  const send = (): void => {
    const id = `res-${state.nextResign}`;
    dispatch({ type: "resign-new", draft: { employeeId: me, by: me,
      sentOn: today, lastDay: notice.lastDay,
      noticeDays: notice.noticeDays, payBy: notice.payBy,
      reason: reason.trim(), letter, edited, chain } });
    toast.show(t("resign.sentToast", { day: formatDate(notice.lastDay,
      lang) }));
    setConfirm(false);
    location.hash = hrefOf("resign", id);
  };
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="rs-h">
      <PageHead id="rs-h" title={t("resign.formTitle")}
        lede={t("resign.formLede")} back={back} />
      <div className={s.split}>
        <div className={s.page}>
          <Card informational pad="md" className={s.block}>
            <SectionHeader level={2} title={t("resign.noticeTitle")} />
            <dl className={s.facts}>
              <dt>{t("resign.noticePeriod")}</dt>
              <dd>{t("resign.days", { count: notice.noticeDays })}</dd>
              <dt>{t("resign.lastDay")}</dt>
              <dd>{formatDate(notice.lastDay, lang)}</dd>
              <dt>{t("resign.payBy")}</dt>
              <dd>{formatDate(notice.payBy, lang)}</dd>
            </dl>
            <p className={s.muted}>{t("resign.noticeSource",
              { days: notice.contractDays })}</p>
          </Card>
          <div className={s.field}>
            <label className={s.label} htmlFor="rs-reason">
              {t("resign.reasonLabel")}</label>
            <input id="rs-reason" className={s.input} type="text"
              maxLength={200} value={reason}
              onChange={(e) => setReason(e.target.value)} />
            <p className={s.muted}>{t("resign.reasonHelp")}</p>
          </div>
          <Card container pad="md" className={s.block}>
            <SectionHeader level={2} title={t("resign.letterTitle")} />
            {editing ? (
              <textarea className={s.letterEdit} value={letter}
                aria-label={t("resign.letterLabel")}
                onChange={(e) => setTyped(e.target.value === template
                  ? null : e.target.value)} />
            ) : (
              <pre className={s.letter} aria-label={t("resign.letterLabel")}
                data-testid="resign-letter">{letter}</pre>
            )}
            <p className={s.muted}>{edited ? t("resign.letterEdited")
              : t("resign.letterPrepared")}</p>
            <div className={s.row}>
              {editing ? (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => setEditing(false)}>
                  {t("resign.doneEditing")}</button>
              ) : (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => setEditing(true)}>
                  {t("resign.edit")}</button>
              )}
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={typed === null}
                onClick={() => { setTyped(null); setEditing(false); }}>
                {t("resign.reset")}</button>
            </div>
          </Card>
        </div>
        <aside aria-label={t("resign.whoSigns")}>
          <Card container pad="md" className={s.block}>
            <SectionHeader level={2} title={t("resign.whoSigns")} />
            <p className={s.muted}>{chain.length === 1
              ? t("resign.routeOne", { name: nameOf(last.personId) })
              : t("resign.routeLine", { first: nameOf(first.personId),
                last: nameOf(last.personId) })}</p>
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => setConfirm(true)}>{t("resign.send")}</button>
            </div>
          </Card>
        </aside>
      </div>
      <Sheet open={confirm} title={t("resign.confirmTitle")}
        onClose={() => setConfirm(false)}>
        <div className={s.block}>
          <p>{t("resign.confirmBody", { day: formatDate(notice.lastDay,
            lang), first: nameOf(first.personId) })}</p>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={send}>{t("resign.confirmYes")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setConfirm(false)}>
              {t("resign.confirmNo")}</button>
          </div>
        </div>
      </Sheet>
      <PageFoot />
    </section>
  );
}
