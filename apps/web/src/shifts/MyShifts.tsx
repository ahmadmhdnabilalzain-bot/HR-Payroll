import { useState } from "react";
import { item } from "../demo/shifts-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { PageHead, StatusPill } from "../ui/templates";
import { useShiftsAct } from "./act";
import { buildView, cellFor, claimCheck, isPublished, scopeOf, swapCheck }
  from "./model";
import { ChangeAsk, ChangeCard } from "./ChangeUi";
import { audit, Ids } from "./ops";
import { CellFace, weekText } from "./parts";
import tpl from "../ui/templates/templates.module.css";
import s from "./shifts.module.css";

/**
 * `#/me/shifts`: my own roster (published weeks only), the days I cannot
 * work, open shifts I may take and swaps I may ask for. The checks run
 * before anything is sent, and no cost is shown here.
 */
export function MyShifts() {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const me = personFor(d, state.role);
  const person = d.shifts.people.find((x) => x.id === me);
  const [note, setNote] = useState("");
  const [swapDate, setSwapDate] = useState("");
  const [mate, setMate] = useState("");
  if (state.role === "it" || person === undefined) return <Outside />;
  const mondays = d.shifts.lib.datesOf(d.shifts.from, d.shifts.weeks)
    .filter((x) => d.shifts.lib.dow(x) === 0).slice(0, 4);
  const row = v.rows.find((r) => r.employeeId === me)!;
  const mine = state.shifts.notes.filter((n) => n.employeeId === me);
  const opens = v.opens.filter((o) => o.filledBy === null &&
    (person.role === o.role || person.canCover.includes(o.role)));
  const myShiftDays = row.cells.filter((c) => c.kind === "shift" &&
    isPublished(v, d, c.branchId, d.shifts.lib.mondayOf(c.date)) &&
    c.date > d.shifts.asOf);
  const mates = d.shifts.people.filter((x) => x.id !== me &&
    x.branchId === person.branchId);
  const swapOk = swapDate === "" || mate === "" ? null
    : swapCheck(d, v, me, mate, swapDate);
  const ask = (): void => {
    const ids = new Ids(state.shifts.nextN);
    act([{ k: "push", f: "swaps", v: item({ id: ids.take("shsw"),
      fromId: me, toId: mate, date: swapDate, reason: note ||
        "No reason given.", on: d.shifts.asOf }) }, ids.op()],
    audit("time.swap-asked", `{who} asked to swap ${d.shifts.lib.dayWord(
      swapDate)} with ${d.shifts.people.find((x) => x.id === mate)!.name}.`,
    "shift", `shsw-${state.shifts.nextN}`, "Swap", "shift-swap"),
    "Swap asked. Your manager signs it off.");
    setSwapDate("");
    setMate("");
  };
  return (
    <section className={`${tpl.page} ${s.page}`} aria-labelledby="mys-h">
      <PageHead id="mys-h" title={t("swShifts.msTitle")}
        lede={t("swShifts.msLede")} />
      {mine.length > 0 && (
        <section className={s.section} aria-labelledby="mys-n">
          <h2 className={s.h2} id="mys-n">{t("swShifts.msNews")}</h2>
          <ul className={s.list}>{mine.slice(0, 5).map((n) => (
            <li key={n.id} className={s.item}><strong>{n.title}</strong>
              <span className={s.muted}>{n.body}</span></li>))}</ul>
        </section>
      )}
      {mondays.map((m) => {
        const pub = isPublished(v, d, person.branchId, m);
        const week = d.shifts.lib.datesOf(m, 1);
        return (
          <section key={m} className={s.section} aria-label={weekText(d, m)}>
            <div className={s.bar}><h2 className={s.h2}>{weekText(d, m)}</h2>
              <StatusPill tone={pub ? "ok" : "neutral"}>{pub
                ? t("swShifts.msPublished")
                : t("swShifts.msNotPublished")}</StatusPill></div>
            {pub ? (
              <ul className={s.list}>{week.filter((x) => d.shifts.lib.dow(x)
                < 5).map((x) => {
                const c = cellFor(v, me, x)!;
                return (
                  <li key={x} className={s.item}><div className={s.itemHead}>
                    <strong>{d.shifts.lib.dayWord(x)}</strong>
                    <span className={s.face}><CellFace d={d} cell={c}
                      here={person.branchId} /></span>
                  </div></li>
                );
              })}</ul>
            ) : (
              <>
                <p className={s.muted}>{t("swShifts.msUnpubHelp")}</p>
                <ul className={s.list}>{week.filter((x) =>
                  d.shifts.lib.dow(x) < 5 && d.shifts.holidayOn(x) === null)
                  .map((x) => (
                    <li key={x} className={s.item}><label className={s.row}>
                      <input type="checkbox" checked={v.away.has(
                        `${me}|${x}`)} onChange={(e) => act(e.target.checked
                        ? [{ k: "put", f: "awayAdd", key: `${me}|${x}`,
                          v: "I cannot work" }, { k: "unmark",
                          f: "awayDrop", v: `${me}|${x}` }]
                        : [{ k: "del", f: "awayAdd", key: `${me}|${x}` },
                          { k: "mark", f: "awayDrop", v: `${me}|${x}` }],
                      audit("time.availability", "{who} changed the days " +
                        `they cannot work: ${d.shifts.lib.dayWord(x)}.`,
                      "employee", me, person.name), e.target.checked
                        ? "Noted: you cannot work that day."
                        : "Noted: you can work that day.")} />
                      {t("swShifts.msCannotWork", {
                        day: d.shifts.lib.dayWord(x) })}</label></li>
                  ))}</ul>
              </>
            )}
          </section>
        );
      })}
      <section className={s.section} aria-labelledby="mys-o">
        <h2 className={s.h2} id="mys-o">{t("swShifts.msOpenHead")}</h2>
        {opens.length === 0 ? (
          <p className={s.muted}>{t("swShifts.msNone")}</p>
        ) : (
          <ul className={s.list}>{opens.map((o) => {
            const chk = claimCheck(d, v, o, me);
            const have = o.claims.find((c) => c.employeeId === me);
            return (
              <li key={o.id} className={s.item}>
                <a className={s.link} href={itemHref("shift-claim", o.id)}>
                  <strong>{d.shifts.branch(o.branchId).name}:
                    {" "}{d.shifts.lib.dayWord(o.date)}</strong></a>
                <span className={s.muted}>{o.reason}</span>
                {chk.blocks.length > 0 && <ul className={s.why}>
                  {chk.blocks.map((x) => <li key={x}>{x}</li>)}</ul>}
                {have !== undefined ? <StatusPill tone="warn">{t(
                  have.decided === null ? "swShifts.msAskedWaiting"
                    : have.decided.verdict === "sign-off"
                      ? "swShifts.msAskedSigned"
                      : "swShifts.msAskedDeclined")}</StatusPill> : (
                  <div className={s.row}>
                    {(["claim", "bid"] as const).map((k) => (
                      <button key={k} type="button" className={`${b.btn} ` +
                        (k === "claim" ? b.primary : b.secondary)}
                      disabled={!chk.ok} onClick={() => {
                        const ids = new Ids(state.shifts.nextN);
                        act([{ k: "push", f: "claims", v: item({
                          id: ids.take("cl"), openId: o.id, employeeId: me,
                          kind: k, note, on: d.shifts.asOf }) }, ids.op()],
                        audit("time.open-shift-claimed", `{who} ${k === "bid"
                          ? "bid for" : "claimed"} an open shift on ` +
                          `${d.shifts.lib.dayWord(o.date)}.`, "shift", o.id,
                        "Open shift", "shift-claim"), "Sent to your " +
                          "manager.");
                      }}>{k === "claim" ? t("swShifts.msClaim")
                        : t("swShifts.msBid")}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}</ul>
        )}
        <label className={s.field}><span>{t("swShifts.msNote")}</span>
          <input value={note} onChange={(e) => setNote(
            e.target.value)} /></label>
      </section>
      <section className={s.section} aria-labelledby="mys-s">
        <h2 className={s.h2} id="mys-s">{t("swShifts.msSwapHead")}</h2>
        <div className={s.form}>
          <label className={s.field}><span>{t("swShifts.msDay")}</span>
            <select value={swapDate} onChange={(e) => setSwapDate(
              e.target.value)}>
              <option value="">{t("swShifts.msChooseDay")}</option>
              {myShiftDays.slice(0, 20).map((c) => <option key={c.date}
                value={c.date}>{d.shifts.lib.dayWord(c.date)}</option>)}
            </select></label>
          <label className={s.field}><span>{t("swShifts.msWith")}</span>
            <select value={mate} onChange={(e) => setMate(e.target.value)}>
              <option value="">{t("swShifts.msChooseMate")}</option>
              {mates.map((x) => <option key={x.id} value={x.id}>{x.name}
              </option>)}</select></label>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={swapOk === null || !swapOk.ok} onClick={ask}>
            {t("swShifts.msAskSwap")}</button>
        </div>
        {swapOk !== null && (
          <ul className={s.why}>{swapOk.blocks.map((x) => <li key={x}>{x}
          </li>)}{swapOk.ok && <li>{t("swShifts.msSwapClean")}</li>}</ul>
        )}
        <ul className={s.list}>{v.swaps.filter((w) => w.fromId === me ||
          w.toId === me).map((w) => (
          <li key={w.id} className={s.item}>
            <a className={s.link} href={itemHref("shift-swap", w.id)}>
              {t("swShifts.msSwapWith", {
                day: d.shifts.lib.dayWord(w.date), name: d.shifts.people
                  .find((x) => x.id === (w.fromId === me ? w.toId
                    : w.fromId))?.name ?? "" })}</a>
            <StatusPill tone={w.decided === null ? "warn" : "ok"}>
              {w.decided === null ? t("swShifts.msWaiting")
                : w.decided.verdict === "sign-off"
                  ? t("swShifts.msSignedOff") : t("swShifts.msDeclined")}
            </StatusPill>
          </li>))}</ul>
      </section>
      <section className={s.section} aria-labelledby="mys-c">
        <h2 className={s.h2} id="mys-c">{t("rot.myTitle")}</h2>
        <p className={s.muted}>{t("rot.myLede")}</p>
        <ChangeAsk people={[person]} />
        <ul className={s.list}>{v.changes.filter((c) => c.employeeId ===
          me).map((c) => <ChangeCard key={c.id} c={c}
          scope={scopeOf(d, state)} />)}</ul>
      </section>
    </section>
  );
}
