import { Skeleton, SkeletonGroup } from "../../ui/Skeleton";
import { Suspense } from "react";
import { fils, type Fils } from "@payroll/engine";
import { hrefOf } from "../../demo/route";
import type { ViewProps } from "../../kernel/ui";
import { Money } from "../../ui/Money";
import { Avatar, Card, SectionHeader } from "../../ui/kit";
import { addOf, dueIn, elementExplanation, restructureOf, scheduleOf }
  from "./calc";
import { ContribPage } from "./ContribPage";
import { ElementForm } from "./ElementForm";
import { ElementPage } from "./ElementPage";
import { Amt, Page } from "./bits";
import { useElPeople } from "./load";
import { settingOf, type PayElementRec } from "./model";
import { Switch } from "./Switch";
import { useEl, type El } from "./useEl";
import b from "../../ui/button.module.css";
import s from "./elements.module.css";

const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((a, x) => a + x, 0n));

/** The next run's elements, through the engine; only while on. */
function NextRun(p: { o: El }) {
  const { o } = p;
  const people = useElPeople();
  const key = people.next.key;
  const month = o.month(key);
  const due = dueIn(o.state.payElements.items, key);
  if (due.length === 0) {
    return <p className={s.muted}>{o.say("next.none", { month })}</p>;
  }
  const ids = [...new Set(due.map((d) => d.rec.employeeId))];
  const added = sum(due.filter((d) => d.rec.kind !== "basic-from-gross")
    .map((d) => d.month.amount));
  return (
    <>
      <Card variant="flat" pad="none" container>
      <ul className={s.rows}>
        {ids.map((id) => {
          const mine = due.filter((d) => d.rec.employeeId === id);
          const split = mine.find((d) => d.rec.kind === "basic-from-gross");
          const g = people.nextGross(id, mine.flatMap(addOf),
            split === undefined ? null : restructureOf(split));
          return (
            <li key={id} className={s.row}>
              <span className={s.rowMain}>
                <span className={s.person}>
                  <Avatar id={id} name={o.name(id)} size={32} />
                  {o.name(id)}</span>
                {mine.map((d) => (
                  <span key={d.rec.id} className={s.total}>
                    <a href={hrefOf("payelements", d.rec.id)}>
                      {d.rec.id}: {d.rec.label}</a>
                    {d.rec.kind === "basic-from-gross"
                      ? <span className={s.muted}>
                        {o.say("next.restructure")}</span>
                      : <Amt value={d.month.amount} x={elementExplanation(
                        o.say, d.rec, d.month, key, o.name(id), o.month)} />}
                  </span>))}
              </span>
              <span className={s.rowSide}>
                {g === null ? <span className={s.muted}>
                  {o.say("next.notPaid")}</span> : (
                  <span className={s.muted}>
                    <GrossPair before={g.before} after={g.after} o={o} />
                  </span>)}
              </span>
            </li>
          );
        })}
      </ul>
      </Card>
      <p className={s.total}>
        <span>{o.say("next.total", { month })}</span>
        <Money value={added} size="sm" tween={false} />
      </p>
    </>
  );
}

function GrossPair(p: { before: Fils; after: Fils; o: El }) {
  const [x, y] = p.o.say("next.person", { before: "\u0000",
    after: "\u0000" }).split("\u0000");
  return (
    <>
      {x}<Money value={p.before} size="sm" tween={false} />{y}
      <Money value={p.after} size="sm" tween={false} />
    </>
  );
}

function NextMonth(p: { o: El }) {
  const people = useElPeople();
  return <>{p.o.say("set.useOn", { month: p.o.month(people.next.key) })}</>;
}

function Row(p: { o: El; r: PayElementRec }) {
  const { o, r } = p;
  return (
    <li className={s.row}>
      <span className={s.rowMain}>
        <a href={hrefOf("payelements", r.id)}>{r.id}: {r.label}</a>
        <span className={`${s.person} ${s.muted}`}>
          <Avatar id={r.employeeId} name={o.name(r.employeeId)} size={32} />
          {o.name(r.employeeId)}</span>
        <span className={s.muted}>{o.say(`kind.${r.kind}`)}. {
          scheduleOf(o.say, r, o.month)}</span>
      </span>
      <span className={s.rowSide}>
        <Amt value={fils(BigInt(r.amount))} />
        <span className={s.status} data-state={r.ended === null
          ? "active" : "ended"}>{r.ended === null ? o.say("st.active")
            : o.say("st.ended", { month: o.month(r.ended.month) })}</span>
      </span>
    </li>
  );
}

function List(p: { o: El }) {
  const { o } = p;
  const on = settingOf(o.state).useInNextRun;
  const items = o.state.payElements.items;
  return (
    <Page title={o.say("list.title")}>
      <p className={s.honest}>{o.say("list.lede")}</p>
      <Switch o={o} which="useInNextRun" label="set.use"
        offText={o.say("set.useOff")}
        onText={(
          <Suspense fallback={<SkeletonGroup><Skeleton /></SkeletonGroup>}>
            <NextMonth o={o} />
          </Suspense>)} />
      <p className={s.actions}>
        {o.canEdit && (
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("payelements", "new")}>{o.say("act.new")}</a>)}
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("payelements", "contributions")}>
          {o.say("act.contrib")}</a>
      </p>
      {items.length === 0 ? <p className={s.muted}>{o.say("list.none")}</p>
        : (
          <Card variant="flat" pad="none" container>
            <ul className={s.rows}>
              {items.map((r) => <Row key={r.id} o={o} r={r} />)}
            </ul>
          </Card>)}
      <Card variant="flat" as="section" labelledBy="el-next-title" container>
        <SectionHeader level={2} id="el-next-title"
          title={o.say("set.title")} />
        {on ? (
          <Suspense fallback={<SkeletonGroup><Skeleton /></SkeletonGroup>}>
            <NextRun o={o} />
          </Suspense>
        ) : <p className={s.muted}>{o.say("next.off")}</p>}
      </Card>
    </Page>
  );
}

/** `#/payelements/...`: the list, the form, one element, and the
 * contribution lines. It guards the seat. */
export function ElementsView(p: ViewProps) {
  const o = useEl();
  const [a, c] = p.rest;
  if (!o.allowed) {
    return (
      <Page title={o.say("na.title")}>
        <p className={s.muted}>{o.say("na.body")}</p>
      </Page>
    );
  }
  if (a === undefined || a === "") return <List o={o} />;
  if (a === "contributions") return <ContribPage o={o} />;
  if (a === "new") return <ElementForm o={o} id="" />;
  if (c === "edit") return <ElementForm o={o} id={a} />;
  return <ElementPage o={o} id={a} />;
}
