import { purchaseNet, signOffRoute } from "@payroll/engine";
import { useState } from "react";
import { Explainable, ExplainLink } from "../components/explain/Explain";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { accountLabel } from "../payables/chart";
import { Amt, crumb, Page, Status, Tabs } from "./Bits";
import { LinesEditor, readLines, textOf, useListFilter, type LineText }
  from "./edit-req";
import { routeExplain } from "./explain-req";
import { centreOk, estimateOf, qtyText } from "./lines-req";
import type { PurchaseState, Requisition } from "./model";
import { maySignReq, nextStep, reqUsed } from "./reduce-req";
import type { Pur } from "./usePur";
import { Empty } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import pc from "./purchase.module.css";
import s from "../payables/payables.module.css";

type Shown = Requisition["state"] | "ordered";
const FILTERS = ["all", "draft", "waiting", "signed-off", "declined",
  "ordered"] as const;

/** A requisition's state as shown: "ordered" once an order stands. */
export const shownState = (p: PurchaseState, r: Requisition): Shown =>
  r.state === "signed-off" && p.orders.some((o) => o.reqId === r.id &&
    o.state !== "cancelled") ? "ordered" : r.state;

/** `#/purchase/requisitions`: every requisition, filtered, searched. */
export function ReqList(p: { pur: Pur }) {
  const { pur } = p;
  const { say } = pur;
  const f = useListFilter<(typeof FILTERS)[number]>("all");
  const rows = [...pur.p.requisitions].reverse().filter((r) =>
    (f.filter === "all" || shownState(pur.p, r) === f.filter) &&
    f.match(r.number, r.title));
  return (
    <Page title={say("req.title")}>
      <Tabs at="requisitions" say={say} />
      <p className={s.muted}>{say("req.intro")}</p>
      {pur.can.raise && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("purchase", "requisitions", "new")}>
          {say("req.add")}</a></div>}
      <div className={`${b.seg} ${b.segWrap}`} role="group"
        aria-label={say("req.filter")}>
        {FILTERS.map((x) => (
          <button key={x} type="button" aria-pressed={f.filter === x}
            className={b.segItem}
            onClick={() => f.setFilter(x)}>{say(`req.f.${x}`)}</button>))}
      </div>
      <label className={s.field}>{say("req.search")}
        <input type="search" value={f.q} onChange={(e) =>
          f.setQ(e.target.value)} /></label>
      <p className={s.muted} aria-live="polite">{say("req.count",
        { n: rows.length })}</p>
      {rows.length === 0 && <Empty compact title={say(
        pur.p.requisitions.length === 0 ? "req.none" : "req.noneMatch")} />}
      <ul className={pc.rows}>
        {rows.map((r) => {
          const st = shownState(pur.p, r);
          return (
            <Card as="li" key={r.id} variant="flat" pad="sm" container>
              <div className={s.rowMain}>
                <a href={hrefOf("purchase", "requisitions", r.id)}>
                  <strong>{r.number}</strong> {r.title}</a>
                <span className={s.muted}>{say("req.rowMeta", {
                  centre: pur.centre(r.costCentre),
                  date: pur.day(r.neededBy) })}</span>
              </div>
              <div className={s.rowSide}>
                <Status state={st} word={say(`req.s.${st}`)} />
                <Amt n={estimateOf(r.lines)} />
              </div>
            </Card>);
        })}
      </ul>
    </Page>
  );
}

/** `#/purchase/requisitions/new` and `/<id>/edit`: a draft. */
export function ReqForm(p: { pur: Pur; id: string }) {
  const { pur } = p;
  const { say } = pur;
  const toast = useToast();
  const base = p.id === "" ? undefined
    : pur.p.requisitions.find((x) => x.id === p.id);
  const [f, setF] = useState({ title: base?.title ?? "",
    costCentre: base?.costCentre ?? "", neededBy: base?.neededBy ?? "",
    note: base?.note ?? "" });
  const [lines, setLines] = useState<LineText[]>(() =>
    textOf(base?.lines ?? []));
  const [errors, setErrors] = useState<string[]>([]);
  const editable = p.id === "" ? pur.can.raise : base !== undefined &&
    base.state === "draft" && base.by === pur.me;
  if (!editable) {
    return <Page title={say("req.title")}>
      <Tabs at="requisitions" say={say} />
      {crumb(pur, "req.back", ["requisitions"])}
      <Card variant="tinted" tone="attention">
        <p>{say("req.gone")}</p></Card></Page>;
  }
  const read = readLines(lines, say);
  const save = (): void => {
    const errs = [
      ...(f.title.trim() === "" ? [say("req.v.title")] : []),
      ...(!centreOk(f.costCentre) ? [say("req.v.centre")] : []),
      ...(f.neededBy === "" ? [say("req.v.date")] : []),
      ...read.errors];
    setErrors(errs);
    if (errs.length > 0) return;
    const target = p.id === "" ? `req-${pur.p.next.req}` : p.id;
    pur.act({ type: "pur-req-save", req: { id: p.id, ...f,
      lines: read.lines }, by: pur.me, on: pur.today });
    toast.show(say("req.saved"));
    navigate("purchase", "requisitions", target);
  };
  const estimate = read.errors.length === 0
    ? read.lines.reduce((a, l) => a + purchaseNet(l.qtyMilli,
      l.estUnitFils), 0) : null;
  return (
    <Page title={base === undefined ? say("req.newTitle")
      : say("req.editTitle", { n: base.number })}>
      <Tabs at="requisitions" say={say} />
      {crumb(pur, "req.back", ["requisitions"])}
      <p className={s.muted}>{say("req.formIntro")}</p>
      <Card container><form className={s.form} noValidate onSubmit={(e) => {
        e.preventDefault(); save(); }}>
        <label className={s.field}>{say("req.fTitle")}
          <input value={f.title} maxLength={200} onChange={(e) =>
            setF({ ...f, title: e.target.value })} /></label>
        <div className={s.grid2}>
          <label className={s.field}>{say("req.fCentre")}
            <select value={f.costCentre} onChange={(e) =>
              setF({ ...f, costCentre: e.target.value })}>
              <option value="">{say("req.pick")}</option>
              {pur.centres.map((c) => <option key={c.id} value={c.id}>
                {c.id}: {c.name}</option>)}
            </select></label>
          <label className={s.field}>{say("req.fNeeded")}
            <input type="date" value={f.neededBy} onChange={(e) =>
              setF({ ...f, neededBy: e.target.value })} /></label>
        </div>
        <label className={s.field}>{say("req.fNote")}
          <textarea value={f.note} maxLength={500} onChange={(e) =>
            setF({ ...f, note: e.target.value })} /></label>
        <LinesEditor pur={pur} lines={lines} onChange={setLines} />
        <ul className={s.where}>
          <li><strong>{say("req.estimate")}</strong>
            {estimate === null ? "-" : <Amt n={estimate} />}</li>
        </ul>
        {errors.length > 0 && <ul className={s.checks} role="alert">
          {errors.map((x) => <li key={x} className={s.error}>{x}</li>)}
        </ul>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("req.save")}</button>
          <a className={`${b.btn} ${b.quiet}`} href={hrefOf("purchase",
            "requisitions", ...(base === undefined ? [] : [base.id]))}>
            {say("cancel")}</a>
        </div>
      </form></Card>
    </Page>
  );
}

/** The route, step by step: who signed, when, or what waits. */
function Route(p: { pur: Pur; r: Requisition }) {
  const { pur, r } = p;
  const { say } = pur;
  if (r.state === "draft") {
    return <p className={s.muted}>{say("req.routeDraft")}</p>;
  }
  return (
    <>
      <p className={s.muted}>{say("req.routeNote")}</p>
      <ol className={s.checks}>
        {r.route.map((role, i) => {
          const sg = r.signs[i];
          const what = sg === undefined
            ? say(i === r.signs.length && r.state === "waiting"
              ? "req.stepWaiting" : "req.stepLater")
            : sg.verdict === "sign-off"
              ? say("req.stepSigned", { name: pur.who(sg.by),
                date: pur.day(sg.on) })
              : say("req.stepDeclined", { name: pur.who(sg.by),
                date: pur.day(sg.on), reason: sg.reason });
          return <li key={`${role}${i}`}><strong>{say("req.step",
            { n: i + 1, role: say(`req.role.${role}`) })}</strong>
          {" "}{what}</li>;
        })}
      </ol>
    </>
  );
}

/** `#/purchase/requisitions/<id>`: one requisition and its steps. */
export function ReqPage(p: { pur: Pur; id: string }) {
  const { pur } = p;
  const { say } = pur;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const r = pur.p.requisitions.find((x) => x.id === p.id);
  if (r === undefined) {
    return <Page title={say("req.title")}>
      <Tabs at="requisitions" say={say} />
      {crumb(pur, "req.back", ["requisitions"])}
      <Card variant="tinted" tone="attention">
        <p>{say("req.gone")}</p></Card></Page>;
  }
  const st = shownState(pur.p, r);
  const total = estimateOf(r.lines);
  const draftRoute = r.state === "draft"
    ? signOffRoute(total, r.costCentre, pur.p.settings.routes) : r.route;
  const ex = routeExplain(r, pur.p.settings.routes, say,
    pur.centre(r.costCentre));
  const mine = r.by === pur.me;
  const step = nextStep(r);
  const sign = maySignReq(r, pur.signRole, pur.me);
  const last = r.signs[r.signs.length - 1];
  const used = reqUsed(pur.p, r.id);
  const rfqs = pur.p.rfqs.filter((x) => x.reqId === r.id);
  const orders = pur.p.orders.filter((x) => x.reqId === r.id);
  const act = (a: Parameters<Pur["act"]>[0], msg: string,
    undo?: Parameters<Pur["act"]>[0]): void => {
    pur.act(a);
    toast.show(msg, undo === undefined ? undefined : () => pur.act(undo));
  };
  const decide = (verdict: "sign-off" | "decline"): void => {
    act({ type: "pur-req-decide", id: r.id, verdict, reason, by: pur.me,
      on: pur.today }, say(verdict === "sign-off" ? "req.signed"
      : "req.declined"), { type: "pur-req-undo", id: r.id, by: pur.me });
    setReason("");
  };
  const why = step === null ? null : mine || r.submittedBy === pur.me
    ? say("req.ownNote") : r.signs.some((x) => x.by === pur.me)
      ? say("req.earlierNote") : pur.signRole !== step
        ? say("req.notRole", { role: say(`req.role.${step}`) }) : null;
  return (
    <Page title={say("req.heading", { n: r.number })}>
      <Tabs at="requisitions" say={say} />
      {crumb(pur, "req.back", ["requisitions"])}
      <div className={s.actions}>
        <Status state={st} word={say(`req.s.${st}`)} />
      </div>
      <Card variant="flat" informational>
      <ul className={s.where}>
        <li><strong>{say("req.fTitle")}</strong>{r.title}</li>
        <li><strong>{say("req.fCentre")}</strong>
          {pur.centre(r.costCentre)}</li>
        <li><strong>{say("req.fNeeded")}</strong>{pur.day(r.neededBy)}</li>
        <li><strong>{say("req.raised")}</strong>{pur.who(r.by)},{" "}
          {pur.day(r.on)}</li>
        {r.note !== "" && <li><strong>{say("req.fNote")}</strong>{r.note}
        </li>}
      </ul>
      </Card>
      <Card container><div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("req.thDesc")}</th>
            <th className={s.num}>{say("req.thQty")}</th>
            <th className={s.num}>{say("req.thUnit")}</th>
            <th className={s.num}>{say("req.thNet")}</th>
            <th>{say("req.thAccount")}</th></tr></thead>
          <tbody>
            {r.lines.map((l) => (
              <tr key={l.id}><td>{l.description}</td>
                <td className={s.num} dir="ltr">{qtyText(l.qtyMilli)}</td>
                <td className={s.num}>{l.estUnitFils === 0
                  ? say("req.noEstimate") : <Amt n={l.estUnitFils} />}</td>
                <td className={s.num}><Amt n={purchaseNet(l.qtyMilli,
                  l.estUnitFils)} /></td>
                <td>{accountLabel(l.account, pur.lang)}</td></tr>))}
          </tbody>
          <tfoot><tr><th colSpan={3}>{say("req.estimate")}</th>
            <td className={s.num}><Explainable explanation={ex}>
              <Amt n={total} /></Explainable></td><td /></tr></tfoot>
        </table>
      </div></Card>
      <Card as="section" labelledBy="req-route" container>
      <SectionHeader id="req-route" title={say("req.route")} />
      <Route pur={pur} r={r} />
      <p className={s.muted}><ExplainLink explanation={ex}>
        {say("req.ex.open")}</ExplainLink></p>
      </Card>
      {r.state === "draft" && mine && (
        <Card container><div className={s.form}>
          {draftRoute.length === 0 && <p className={s.error} role="alert">
            {say("req.noRoute")}</p>}
          <div className={s.actions}>
            <a className={`${b.btn} ${b.secondary}`} href={hrefOf(
              "purchase", "requisitions", r.id, "edit")}>{say("req.edit")}
            </a>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={draftRoute.length === 0 || !pur.can.raise}
              onClick={() => act({ type: "pur-req-submit", id: r.id,
                by: pur.me, on: pur.today }, say("req.sent"),
              { type: "pur-req-takeback", id: r.id, by: pur.me })}>
              {say("req.send")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => { pur.act({ type: "pur-req-delete", id: r.id,
                by: pur.me }); toast.show(say("req.deleted"));
              navigate("purchase", "requisitions"); }}>
              {say("req.delete")}</button>
          </div>
        </div></Card>)}
      {step !== null && (
        <Card container><div className={s.form}>
          <Card variant="tinted" tone="attention">
            <p>{say("req.waitingFor", { role: say(`req.role.${step}`) })}</p>
          </Card>
          {why !== null && <p className={s.muted}>{why}</p>}
          {sign && (
            <>
              <label className={s.field}>{say("req.declineWhy")}
                <input value={reason} onChange={(e) =>
                  setReason(e.target.value)} /></label>
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => decide("sign-off")}>
                  {say("act.signOff")}</button>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  disabled={reason.trim().length < 3}
                  onClick={() => decide("decline")}>
                  {say("act.decline")}</button>
              </div>
            </>)}
          {r.submittedBy === pur.me && r.signs.length === 0 && (
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => act({ type: "pur-req-takeback", id: r.id,
                  by: pur.me }, say("req.takenBack"))}>
                {say("act.takeBack")}</button></div>)}
        </div></Card>)}
      {last !== undefined && last.by === pur.me && !used && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act({ type: "pur-req-undo", id: r.id,
              by: pur.me }, say("req.undone"))}>
            {say("act.takeBackDecision")}</button></div>)}
      {r.state === "declined" && <Card variant="tinted" tone="critical">
        <p>{say("req.declinedNote")}</p></Card>}
      {r.state === "signed-off" && !used && (
        <div className={s.form}>
          <Card variant="tinted" tone="positive">
            <p>{say("req.signedNote")}</p></Card>
          {pur.can.buy && <div className={s.actions}>
            <a className={`${b.btn} ${b.primary}`} href={hrefOf("purchase",
              "rfq", "new", "from", r.id)}>{say("req.toRfq")}</a>
            <a className={`${b.btn} ${b.secondary}`} href={hrefOf(
              "purchase", "orders", "new", "from", `req:${r.id}`)}>
              {say("req.toOrder")}</a>
          </div>}
        </div>)}
      <Card as="section" labelledBy="req-where" container>
      <SectionHeader id="req-where" title={say("req.where")} />
      <ul className={s.where}>
        <li>{say("req.whereList")} <a href={hrefOf("purchase",
          "requisitions")}>{say("req.title")}</a></li>
        {rfqs.map((x) => <li key={x.id}>{say("req.whereRfq")} <a
          href={hrefOf("purchase", "rfq", x.id)}>{x.number}</a>{" "}
          ({say(`rfq.s.${x.state}`)})</li>)}
        {orders.map((x) => <li key={x.id}>{say("req.whereOrder")} <a
          href={hrefOf("purchase", "orders", x.id)}>{x.number}</a></li>)}
        {orders.length === 0 && <li>{say("req.whereNone")}</li>}
        <li>{say("req.whereAudit")} <a href={hrefOf("reports", "audit")}>
          {say("req.auditLink")}</a></li>
      </ul>
      </Card>
    </Page>
  );
}
