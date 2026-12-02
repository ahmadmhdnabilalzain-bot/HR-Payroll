import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { isCurrent, mayApply, mayCount, mayNoticeRows } from "./access";
import { applyRequest, positionFor } from "./model";
import { interestsOf } from "./log";
import { NOTE_MAX } from "./state";
import { windowText } from "./text";
import { fill, pick, W } from "./words";
import s from "./InternalJobs.module.css";

/** `#/internal-jobs/<reqKey>`: one position, the interest and notices. */
export function InternalPosition({ reqKey }: { reqKey: string }) {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const [note, setNote] = useState("");
  const back = { label: pick(W.back, lang), href: hrefOf("internal-jobs") };
  const pos = positionFor(data, state, reqKey);
  if (pos === null) return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} back={back} />
      <Empty compact title={pick(W.notFound, lang)} />
    </div>);
  const me = personFor(data, state.role);
  const rows = interestsOf(state).filter((i) => i.reqKey === reqKey);
  const mine = rows.find((i) => i.employeeId === me);
  const who = data.people.person(me);
  const send = (): void => {
    const request = applyRequest(who, reqKey, note.trim());
    if (request === null) return;
    dispatch({ type: "internaljobs", request, by: me, role: state.role,
      on: data.hiring.asOf });
    setNote("");
    toast.show(pick(W.sent, lang));
  };
  return (
    <div className={t.page}>
      <PageHead title={pos.title} lede={windowText(pos, lang)} back={back} />
      <Card informational>
        <div className={s.facts}>
          <p className={s.muted}>
            {pick(W.department, lang)}: {pos.department}</p>
          <p className={s.muted}>{pick(W.place, lang)}: {pos.place}</p>
          <p className={s.muted}>{pick(W.grade, lang)}: {pos.grade}</p>
          <p className={s.muted}>
            {pick(W.headcount, lang)}: {pos.headcount}</p>
          <p className={s.muted}>{pick(W.manager, lang)}: {pos.managerName}</p>
          {pos.signedOffIso !== null && <p className={s.muted}>
            {pick(W.signedOff, lang)}: {formatDate(pos.signedOffIso, lang)}
          </p>}
        </div>
      </Card>
      {mayApply(state.role, state.readOnly) && (
        <Card as="section" labelledBy="yi-h" container>
          <SectionHeader level={2} id="yi-h" title={pick(W.yours, lang)} />
          {mine !== undefined ? (
            <StatusChip tone="positive">{fill(pick(W.sentOn, lang),
              { date: formatDate(mine.on, lang) })}</StatusChip>
          ) : who === null || !isCurrent(who) ? (
            <StatusChip tone="attention">{pick(W.notStaff, lang)}</StatusChip>
          ) : (
            <form className={s.form} onSubmit={(e) => {
              e.preventDefault(); send();
            }}>
              <label className={t.field}>{pick(W.note, lang)}
                <textarea value={note} maxLength={NOTE_MAX}
                  onChange={(e) => setNote(e.target.value)} /></label>
              <p className={s.hint}>{pick(W.noteHint, lang)}</p>
              <Button type="submit" variant="primary">
                {pick(W.interest, lang)}</Button>
            </form>
          )}
        </Card>
      )}
      {mayCount(state.role) && (
        <Card informational>
          <p className={s.muted}>
            {fill(pick(W.countHr, lang), { count: String(rows.length) })}
          </p>
        </Card>
      )}
      {mayNoticeRows(state.role, me, pos.managerId) && (
        <Card as="section" labelledBy="nt-h" informational>
          <SectionHeader level={2} id="nt-h"
            title={pick(W.noticesTitle, lang)} />
          {rows.every((i) => !i.notice) ? (
            <Empty compact title={pick(W.noticesNone, lang)} />
          ) : (
            <ul className={s.log}>
              {rows.filter((i) => i.notice).map((i) => (
                <li key={i.seq} className={s.logRow}>
                  {fill(pick(W.noticeRow, lang), {
                    name: data.people.person(i.employeeId)?.name[lang] ??
                      i.name,
                    date: formatDate(i.on, lang) })}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
