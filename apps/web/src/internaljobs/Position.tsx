import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import s from "../talentx/switch/switch.module.css";
import { useToast } from "../ui/Toast";
import { isCurrent, mayApply, mayCount, mayNoticeRows } from "./access";
import { applyRequest, positionFor } from "./model";
import { interestsOf } from "./log";
import { NOTE_MAX } from "./state";
import { windowText } from "./text";
import { fill, pick, W } from "./words";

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
      <p className={s.muted}>{pick(W.department, lang)}: {pos.department}</p>
      <p className={s.muted}>{pick(W.place, lang)}: {pos.place}</p>
      <p className={s.muted}>{pick(W.grade, lang)}: {pos.grade}</p>
      <p className={s.muted}>{pick(W.headcount, lang)}: {pos.headcount}</p>
      <p className={s.muted}>{pick(W.manager, lang)}: {pos.managerName}</p>
      {pos.signedOffIso !== null && <p className={s.muted}>
        {pick(W.signedOff, lang)}: {formatDate(pos.signedOffIso, lang)}</p>}
      {mayApply(state.role, state.readOnly) && (
        <section aria-labelledby="yi-h" className={t.block}>
          <h2 id="yi-h" className={s.h2}>{pick(W.yours, lang)}</h2>
          {mine !== undefined ? (
            <p className={s.state}>{fill(pick(W.sentOn, lang),
              { date: formatDate(mine.on, lang) })}</p>
          ) : who === null || !isCurrent(who) ? (
            <p className={s.note}>{pick(W.notStaff, lang)}</p>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); send(); }}>
              <label className={t.field}>{pick(W.note, lang)}
                <textarea value={note} maxLength={NOTE_MAX}
                  onChange={(e) => setNote(e.target.value)} /></label>
              <p className={s.muted}>{pick(W.noteHint, lang)}</p>
              <Button type="submit" variant="primary">
                {pick(W.interest, lang)}</Button>
            </form>
          )}
        </section>
      )}
      {mayCount(state.role) && <p className={s.muted}>
        {fill(pick(W.countHr, lang), { count: String(rows.length) })}</p>}
      {mayNoticeRows(state.role, me, pos.managerId) && (
        <section aria-labelledby="nt-h" className={t.block}>
          <h2 id="nt-h" className={s.h2}>{pick(W.noticesTitle, lang)}</h2>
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
        </section>
      )}
    </div>
  );
}
