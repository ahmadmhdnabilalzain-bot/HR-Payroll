import { useState } from "react";
import { daysBetween, type IcpGraceCategory } from "@payroll/engine";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import h from "../people/hiring/hiring.module.css";
import { BookControl, Guard, NotComputed, SubNav, Why } from "./Bits";
import { reasonOf } from "./HirePage";
import { ICP_CATEGORIES, leaverRows, type LeaverRow } from "./model";
import { useLr } from "./use";
import type { Key } from "./words";
import s from "./labourrules.module.css";

const CAT: Record<IcpGraceCategory, Key> = {
  "long-term-residence": "icpLong",
  "skilled-or-property-owner": "icpSkilled",
  "guarantor-or-host": "icpGuarantor", other: "icpOther" };

function LeaverCard(p: { r: LeaverRow }) {
  const o = useLr();
  const { say } = o;
  const { r } = p;
  const v = r.due.value;
  const n = daysBetween(r.endOn, v.duesDueDate);
  const g = v.icpGrace;
  const lines = [say("duesLine", { n, date: o.day(v.duesDueDate) }),
    ...(g === null ? [] : [say("graceLine", { days: g.days,
      fine: o.money(g.overstayFinePerDayFils) })]),
    say("exExit1"), say("exExit2")];
  return (
    <Card as="li" pad="md">
      <div data-leaver={r.personId}>
        <SectionHeader title={r.name} sub={
          <StatusChip tone="neutral" quiet>{r.source === "left"
            ? say("srcLeft") : say("srcRequest")}</StatusChip>} />
        <p className={s.line}>{say("endsOn", { date: o.day(r.endOn) })}</p>
        <p className={s.line} data-dues="">{say("duesLine", { n,
          date: o.day(v.duesDueDate) })}</p>
        {g !== null && (
          <p className={s.line} data-grace="">{say("graceLine", {
            days: g.days, fine: o.money(g.overstayFinePerDayFils) })}</p>)}
        <NotComputed lead={say("ncCancelWithinDays")}
          why={reasonOf(o, "cancelWithinDays")} />
        <p className={s.line}>{say("cancelAsap")}</p>
        <p className={s.line}>{say("reminderLabel")}.</p>
        <div className={s.actions}>
          <BookControl taskId={r.taskId} label={r.name}
            onBook={() => o.book({ kind: "exit-book", ref: r.ref,
              title: say("taskExitTitle", { name: r.name }),
              note: say("taskExitNote", { end: o.day(r.endOn),
                date: o.day(v.duesDueDate) }), due: v.duesDueDate },
            "booked")} />
          <Why label={r.name} title={say("exExitTitle")} lines={lines}
            trace={r.due.trace} />
        </div>
      </div>
    </Card>
  );
}

/** `#/labourrules/exit`: the dues date and the visa grace of leavers. */
export function ExitPage() {
  const o = useLr();
  const { say, data, state } = o;
  const [cat, setCat] = useState<IcpGraceCategory>("other");
  const rows = leaverRows(data, state, cat);
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("exitTitle")} lede={say("exitLede")} />
        <SubNav here="exit" />
        <label className={h.field}>
          <span>{say("icpLabel")}</span>
          <select value={cat} onChange={(e) =>
            setCat(e.target.value as IcpGraceCategory)}>
            {ICP_CATEGORIES.map((c) => (
              <option key={c} value={c}>{say(CAT[c])}</option>))}
          </select>
        </label>
        {rows.length === 0 ? <p className={s.line}>{say("exitNone")}</p> : (
          <ul className={s.list} aria-label={say("exitListLabel")}
            data-leaver-list="">
            {rows.map((r) => <LeaverCard key={r.ref} r={r} />)}
          </ul>)}
      </div>
    </Guard>
  );
}
