import { Skeleton, SkeletonGroup } from "../../ui/Skeleton";
import { Suspense, useState } from "react";
import { dueMonths, fils } from "@payroll/engine";
import { ExplainLink } from "../../components/explain/Explain";
import { hrefOf } from "../../demo/route";
import { Card, SectionHeader } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { elementExplanation, monthOf, scheduleOf } from "./calc";
import { Amt, Page } from "./bits";
import { useElPeople } from "./load";
import { ruleOf, spanOf, type PayElementRec } from "./model";
import type { El } from "./useEl";
import b from "../../ui/button.module.css";
import s from "./elements.module.css";

/** The element in the next run, and the months it pays in the next
 * twelve (both from the engine). */
function NextOf(p: { o: El; r: PayElementRec }) {
  const { o, r } = p;
  const key = useElPeople().next.key;
  const m = monthOf(r, key);
  const months = dueMonths(ruleOf(r), spanOf(r), key, 12);
  const x = elementExplanation(o.say, r, m, key, o.name(r.employeeId),
    o.month);
  return (
    <>
      <dl className={s.dl}>
        <dt>{m.due ? o.say("page.inNext", { month: o.month(key) })
          : o.say("page.notDue", { month: o.month(key) })}</dt>
        <dd>{m.due ? <Amt value={m.amount} x={x} /> : "—"}</dd>
      </dl>
      {m.due && <p><ExplainLink explanation={x}>{o.say("act.why")}
      </ExplainLink></p>}
      <h2 className={s.h2}>{o.say("page.next12")}</h2>
      {months.length === 0 ? <p className={s.muted}>
        {o.say("page.noMonths")}</p> : (
        <ul className={s.chips}>
          {months.map((ym) => <li key={ym}>{o.month(ym)}</li>)}
        </ul>)}
    </>
  );
}

function EndForm(p: { o: El; r: PayElementRec }) {
  const { o, r } = p;
  const toast = useToast();
  const [month, setMonth] = useState(r.end ?? r.start);
  const ok = /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month >= r.start;
  return (
    <div className={s.actions}>
      <label className={s.field}>{o.say("page.endMonth")}
        <input type="month" value={month} min={r.start} dir="ltr"
          onChange={(e) => setMonth(e.target.value)} /></label>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        disabled={!ok} onClick={() => {
          o.act({ type: "pel-end", id: r.id, month, by: o.me,
            on: o.stamp() });
          toast.show(o.say("toast.ended", { id: r.id,
            month: o.month(month) }));
        }}>{o.say("act.end")}</button>
    </div>
  );
}

export function ElementPage(p: { o: El; id: string }) {
  const { o } = p;
  const r = o.state.payElements.items.find((x) => x.id === p.id);
  if (r === undefined) {
    return (
      <Page title={p.id}>
        <p className={s.muted}>{o.say("page.notFound")}</p>
        <p><a href={hrefOf("payelements")}>{o.say("act.back")}</a></p>
      </Page>
    );
  }
  return (
    <Page title={`${r.id}: ${r.label}`}>
      <p><a href={hrefOf("payelements")}>{o.say("act.back")}</a></p>
      <Card variant="flat" pad="md">
      <dl className={s.dl}>
        <dt>{o.say("page.person")}</dt><dd>{o.name(r.employeeId)}</dd>
        <dt>{o.say("page.kind")}</dt><dd>{o.say(`kind.${r.kind}`)}</dd>
        <dt>{o.say("page.schedule")}</dt>
        <dd>{scheduleOf(o.say, r, o.month)}</dd>
        <dt>{o.say(`form.amount.${r.kind}`)}</dt>
        <dd><Amt value={fils(BigInt(r.amount))} /></dd>
        <dt>{o.say("page.from")}</dt><dd>{o.month(r.start)}</dd>
        <dt>{o.say("page.to")}</dt>
        <dd>{r.end === null ? o.say("page.open") : o.month(r.end)}</dd>
        <dt>{o.say("col.status")}</dt>
        <dd>{r.ended === null ? o.say("st.active")
          : o.say("st.ended", { month: o.month(r.ended.month) })}</dd>
      </dl>
      </Card>
      <Suspense fallback={<SkeletonGroup><Skeleton /></SkeletonGroup>}>
        <NextOf o={o} r={r} />
      </Suspense>
      {o.canEdit && r.ended === null && (
        <>
          <p><a className={`${b.btn} ${b.primary}`}
            href={hrefOf("payelements", r.id, "edit")}>
            {o.say("act.change")}</a></p>
          <EndForm o={o} r={r} />
        </>)}
      {r.ended !== null && <p className={s.muted}>
        {o.say("form.endedNote")}</p>}
      <SectionHeader level={2} title={o.say("page.history")} />
      <Card variant="flat" pad="none" informational>
      <ul className={s.rows}>
        <li className={s.muted}>{o.say("page.created", {
          name: o.who(r.created.by), date: o.day(r.created.on) })}</li>
        {r.changes.map((c, i) => (
          <li key={i} className={s.muted}>{o.say("page.changed", {
            name: o.who(c.by), date: o.day(c.on) })}</li>))}
        {r.ended !== null && (
          <li className={s.muted}>{o.say("page.endedBy", {
            month: o.month(r.ended.month), name: o.who(r.ended.by),
            date: o.day(r.ended.on) })}</li>)}
      </ul>
      </Card>
    </Page>
  );
}
