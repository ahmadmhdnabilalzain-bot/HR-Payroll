import { useState } from "react";
import type { Person } from "../demo/data/shifts-types";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { StatusPill } from "../ui/templates";
import { useShiftsAct } from "./act";
import {
  askChangeOps,
  changeAudit,
  changeCheck,
  declineChangeOps,
  mayDecide,
  shiftLabel,
  signOffChangeOps,
} from "./change";
import { buildView, scopeOf, type ChangeView, type Scope } from "./model";
import { doer, Ids } from "./ops";
import s from "./shifts.module.css";

const nameOf = (names: readonly Person[], id: string): string =>
  names.find((x) => x.id === id)?.name ?? id;

/** One change request, the checks on it, and the sign off. */
export function ChangeCard(p: { c: ChangeView; scope: Scope }) {
  const { data: d, state } = useDemo();
  const { t } = useLocale();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const me = personFor(d, state.role);
  const [why, setWhy] = useState("");
  const c = p.c;
  const open = c.decided === null;
  const may = open && mayDecide(d, p.scope, c);
  const own = open && !may && (c.by === me || c.employeeId === me);
  const chk = open ? changeCheck(d, v, t, c.employeeId, c.date, c.toShiftId)
    : null;
  const w = (): ReturnType<typeof doer> => doer(d, state.role, me);
  const word = c.decided === null ? t("rot.waiting")
    : c.decided.verdict === "sign-off" ? t("rot.signedOff")
      : t("rot.declined");
  return (
    <li className={s.item}>
      <div className={s.itemHead}>
        <a className={s.link} href={itemHref("shift-swap", c.id)}>
          <strong>{t("rot.cardTitle", { name: nameOf(d.shifts.people,
            c.employeeId), from: shiftLabel(d, c.fromShiftId),
          to: shiftLabel(d, c.toShiftId), day: d.shifts.lib.dayWord(
            c.date) })}</strong></a>
        <StatusPill tone={open ? "warn" : "ok"}>{word}</StatusPill>
      </div>
      <span className={s.muted}>{c.reason}</span>
      {c.decided?.verdict === "decline" && <span className={s.muted}>
        {t("rot.declinedWhy", { why: c.decided.reason })}</span>}
      {chk !== null && (
        <ul className={s.why} aria-label={t("rot.checks")}>
          {chk.blocks.map((x) => <li key={x}>{x}</li>)}
          {chk.notes.map((x) => <li key={x}>{x}</li>)}
          {chk.ok && chk.notes.length === 0 && <li>{t("rot.cOk")}</li>}
          {chk.ok && chk.cost > 0n && p.scope.sawCost && <li>
            {t("rot.cPay")} <Money value={chk.cost} size="sm"
              tween={false} /></li>}
        </ul>
      )}
      {own && <span className={s.muted}>{t("rot.otherSigns")}</span>}
      {may && chk !== null && (
        <>
          <label className={s.field}><span>{t("rot.declineWhy")}</span>
            <input value={why} onChange={(e) => setWhy(e.target.value)} />
          </label>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!chk.ok} onClick={() => act(signOffChangeOps(d, v,
                new Ids(state.shifts.nextN), w(), t, c), changeAudit(d, t,
                c, "signed-off"), t("rot.toastSigned"))}>
              {t("rot.signOff")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              disabled={why.trim() === ""} onClick={() => act(
                declineChangeOps(d, new Ids(state.shifts.nextN), w(), t, c,
                  why.trim()), changeAudit(d, t, c, "declined"),
                t("rot.toastDeclined"))}>{t("rot.decline")}</button>
          </div>
        </>
      )}
      {open && (may || c.by === me) && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act([{ k: "pull", f: "changeReqs", id: c.id }],
              changeAudit(d, t, c, "withdrawn"), t("rot.toastWithdrawn"))}>
            {t("rot.withdraw")}</button>
        </div>
      )}
    </li>
  );
}

/** Ask to change one future shift to another shift, with a reason. */
export function ChangeAsk(p: { people: readonly Person[] }) {
  const { data: d, state } = useDemo();
  const { t } = useLocale();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const me = personFor(d, state.role);
  const [who, setWho] = useState(p.people.length === 1 ?
    (p.people[0]?.id ?? "") : "");
  const [date, setDate] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const row = v.rows.find((r) => r.employeeId === who);
  const days = (row?.cells ?? []).filter((c) => c.kind === "shift" &&
    c.date > d.shifts.asOf && !c.onLeave).slice(0, 24);
  const cell = days.find((c) => c.date === date);
  const chk = cell === undefined || to === "" ? null
    : changeCheck(d, v, t, who, date, to);
  const go = (): void => {
    if (cell === undefined || cell.shiftId === null) return;
    const ids = new Ids(state.shifts.nextN);
    const req = { employeeId: who, date, fromShiftId: cell.shiftId,
      toShiftId: to, reason: reason.trim() };
    const made = askChangeOps(d, ids, doer(d, state.role, me), t, req);
    act(made.ops, changeAudit(d, t, { ...req, id: made.id, by: me,
      on: d.shifts.asOf }, "asked"), t("rot.toastAsked"));
    setDate("");
    setTo("");
    setReason("");
  };
  const asked = chk !== null;
  return (
    <div className={s.form}>
      {p.people.length > 1 && (
        <label className={s.field}><span>{t("rot.fFor")}</span>
          <select value={who} aria-label={t("rot.fFor")}
            onChange={(e) => { setWho(e.target.value);
            setDate(""); }}>
            <option value="" disabled>{t("fixPick.shiftPerson")}</option>
            {p.people.map((x) => <option key={x.id} value={x.id}>{x.name}
            </option>)}</select></label>
      )}
      <label className={s.field}><span>{t("rot.fDay")}</span>
        <select value={date} aria-label={t("rot.fDay")}
          onChange={(e) => setDate(e.target.value)}>
          <option value="">{t("rot.chooseDay")}</option>
          {days.map((c) => <option key={c.date} value={c.date}>
            {d.shifts.lib.dayWord(c.date)}: {shiftLabel(d, c.shiftId!)}
          </option>)}</select></label>
      <label className={s.field}><span>{t("rot.fTo")}</span>
        <select value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">{t("rot.chooseShift")}</option>
          {d.shifts.shifts.filter((x) => x.id !== cell?.shiftId).map((x) => (
            <option key={x.id} value={x.id}>{x.label}, {d.shifts.lib.hours(
              x, false, date === "" ? d.shifts.asOf : date)}</option>))}
        </select></label>
      <label className={s.field}><span>{t("rot.fWhy")}</span>
        <input value={reason} aria-label={t("rot.fWhy")}
          onChange={(e) => setReason(e.target.value)} />
      </label>
      <button type="button" className={`${b.btn} ${b.primary}`}
        disabled={!asked || !chk.ok || reason.trim() === ""} onClick={go}>
        {t("rot.askBtn")}</button>
      {asked && (
        <ul className={s.why} aria-label={t("rot.checks")}>
          {chk.blocks.map((x) => <li key={x}>{x}</li>)}
          {chk.notes.map((x) => <li key={x}>{x}</li>)}
          {chk.ok && chk.notes.length === 0 && <li>{t("rot.cOk")}</li>}
        </ul>
      )}
    </div>
  );
}

/** The requests of a branch, newest first, with the sign off. */
export function ChangeList(p: { branchId: string }) {
  const { data: d, state } = useDemo();
  const { t } = useLocale();
  const v = buildView(d, state.shifts);
  const scope = scopeOf(d, state);
  const here = v.changes.filter((c) => d.shifts.people.find((x) =>
    x.id === c.employeeId)?.branchId === p.branchId);
  return here.length === 0 ? <p className={s.muted}>{t("rot.chgNone")}</p>
    : <ul className={s.list}>{here.map((c) => <ChangeCard key={c.id}
      c={c} scope={scope} />)}</ul>;
}
