import { purchaseNet, signOffRoute } from "@payroll/engine";
import { useState } from "react";
import { Explainable, ExplainLink } from "../components/explain/Explain";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { accountLabel } from "../payables/chart";
import { Amt, headState, Page, Status, Tabs, trail } from
  "./Bits";
import { DocSheet, Facts, SheetHead } from "./doc";
import { LinesEditor, readLines, textOf, useListFilter, type LineText }
  from "./edit-req";
import { routeExplain } from "./explain-req";
import { centreOk, estimateOf, qtyText } from "./lines-req";
import type { PurchaseState, Requisition } from "./model";
import { maySignReq, nextStep, reqUsed } from "./reduce-req";
import type { Pur } from "./usePur";
import { Empty } from "../ui/templates";
import { DataTable, type Column } from "../ui/DataTable";
import { Spine, type SpineStep } from "../ui/Spine";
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
  const cols: Column<Requisition>[] = [
    { key: "number", head: say("col.number"), cell: (r) => r.number },
    { key: "title", head: say("col.title"), cell: (r) => r.title },
    { key: "centre", head: say("col.centre"),
      cell: (r) => pur.centre(r.costCentre) },
    { key: "needed", head: say("col.needed"),
      cell: (r) => pur.day(r.neededBy) },
    { key: "status", head: say("col.status"), cell: (r) => {
      const st = shownState(pur.p, r);
      return <Status state={st} word={say(`req.s.${st}`)} />;
    } },
    { key: "est", head: say("col.estimate"), end: true,
      cell: (r) => <Amt n={estimateOf(r.lines)} /> }];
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
      {rows.length > 0 && <DataTable caption={say("req.title")}
        columns={cols} rows={rows} rowKey={(r) => r.id}
        href={(r) => hrefOf("purchase", "requisitions", r.id)} />}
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
    return <Page title={say("req.title")}
      crumbs={trail(pur, "req.title", ["requisitions"])}>
      <Tabs at="requisitions" say={say} />
      <p className={s.note}>{say("req.gone")}</p></Page>;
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
      : say("req.editTitle", { n: base.number })}
      crumbs={trail(pur, "req.title", ["requisitions"])}>
      <Tabs at="requisitions" say={say} />
      <p className={s.muted}>{say("req.formIntro")}</p>
      <form className={s.form} noValidate onSubmit={(e) => {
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
      </form>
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
  const steps: SpineStep[] = r.route.map((role, i) => {
    const sg = r.signs[i];
    const now = sg === undefined && i === r.signs.length &&
      r.state === "waiting";
    return { id: `${role}${i}`, label: say(`req.role.${role}`),
      state: sg !== undefined && sg.verdict === "sign-off" ? "done"
        : now ? "now" : "later",
      word: sg === undefined ? say(now ? "req.stepWaiting"
        : "req.stepLater") : sg.verdict === "sign-off"
        ? say("req.stepDone", { name: pur.who(sg.by),
          date: pur.day(sg.on) })
        : say("req.stepDeclined", { name: pur.who(sg.by),
          date: pur.day(sg.on), reason: sg.reason }) };
  });
  return (
    <>
      <p className={s.muted}>{say("req.routeNote")}</p>
      <Spine steps={steps} label={say("req.routeLabel")} />
    </>
  );
}

/** `#/purchase/requisitions/<id>`: one requisition and its steps. */
export function ReqPage(p: { pur: Pur; id: string }) {
  const { pur } = p;
  const { say } = pur;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [declining, setDeclining] = useState(false);
  const r = pur.p.requisitions.find((x) => x.id === p.id);
  if (r === undefined) {
    return <Page title={say("req.title")}
      crumbs={trail(pur, "req.title", ["requisitions"])}>
      <Tabs at="requisitions" say={say} />
      <p className={s.note}>{say("req.gone")}</p></Page>;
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
    setDeclining(false);
  };
  const why = step === null ? null : mine || r.submittedBy === pur.me
    ? say("req.ownNote") : r.signs.some((x) => x.by === pur.me)
      ? say("req.earlierNote") : pur.signRole !== step
        ? say("req.notRole", { role: say(`req.role.${step}`) }) : null;
  const bar = sign ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => decide("sign-off")}>{say("act.signOff")}</button>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        aria-expanded={declining} onClick={() => setDeclining(true)}>
        {say("act.decline")}</button>
    </>) : undefined;
  const cols: Column<Requisition["lines"][number]>[] = [
    { key: "d", head: say("req.thDesc"), cell: (l) => l.description },
    { key: "q", head: say("req.thQty"), end: true,
      cell: (l) => <span dir="ltr">{qtyText(l.qtyMilli)}</span> },
    { key: "u", head: say("req.thUnit"), end: true,
      cell: (l) => l.estUnitFils === 0 ? say("req.noEstimate")
        : <Amt n={l.estUnitFils} /> },
    { key: "n", head: say("req.thNet"), end: true,
      cell: (l) => <Amt n={purchaseNet(l.qtyMilli, l.estUnitFils)} /> },
    { key: "a", head: say("req.thAccount"),
      cell: (l) => accountLabel(l.account, pur.lang) }];
  return (
    <Page title={say("req.heading", { n: r.number })}
      crumbs={trail(pur, "req.title", ["requisitions"])}
      state={headState(st, say(`req.s.${st}`))} actions={bar}>
      <Tabs at="requisitions" say={say} />
      {sign && declining && (
        <div className={s.form}>
          <label className={s.field}>{say("req.declineWhy")}
            <input value={reason} onChange={(e) =>
              setReason(e.target.value)} /></label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={reason.trim().length < 3}
              onClick={() => decide("decline")}>{say("act.decline")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => { setDeclining(false); setReason(""); }}>
              {say("cancel")}</button>
          </div>
        </div>)}
      <DocSheet pur={pur} label={say("doc.req")} title={say("doc.req")}
        reference={r.number} date={pur.day(r.on)}>
        <Facts items={[
          [say("req.fTitle"), r.title],
          [say("req.fCentre"), pur.centre(r.costCentre)],
          [say("req.fNeeded"), pur.day(r.neededBy)],
          [say("req.raised"), `${pur.who(r.by)}, ${pur.day(r.on)}`],
          ...(r.note !== "" ? [[say("req.noteShown"), r.note] as
            [string, string]] : []),
          [say("doc.related"), <span key="rel">
            {rfqs.map((x) => <span key={x.id}>{say("req.whereRfq")}{" "}
              <a href={hrefOf("purchase", "rfq", x.id)}>{x.number}</a>{" "}
              ({say(`rfq.s.${x.state}`)}){" "}</span>)}
            {orders.map((x) => <span key={x.id}>{say("req.whereOrder")}{" "}
              <a href={hrefOf("purchase", "orders", x.id)}>{x.number}</a>
              {" "}</span>)}
            {orders.length === 0 && rfqs.length === 0 &&
              say("req.whereNone")}
            <a href={hrefOf("reports", "audit")}>{say("req.auditLink")}</a>
          </span>]]} />
        <DataTable caption={say("req.heading", { n: r.number })}
          columns={cols} rows={r.lines} rowKey={(l) => l.id}
          totals={{ d: say("req.estimate"), n: <Explainable
            explanation={ex}><Amt n={total} /></Explainable> }} />
        <SheetHead>{say("req.route")}</SheetHead>
        <Route pur={pur} r={r} />
        <p className={s.muted}><ExplainLink explanation={ex}>
          {say("req.ex.open")}</ExplainLink></p>
      </DocSheet>
      {r.state === "draft" && mine && (
        <div className={s.form}>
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
        </div>)}
      {step !== null && (
        <div className={s.form}>
          <p className={s.note}>{say(sign ? "req.waitingForYou"
            : "req.waitingFor", { role: say(`req.role.${step}`) })}</p>
          {!sign && why !== null && <p className={s.muted}>{why}</p>}
          {r.submittedBy === pur.me && r.signs.length === 0 && (
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => act({ type: "pur-req-takeback", id: r.id,
                  by: pur.me }, say("req.takenBack"))}>
                {say("act.takeBack")}</button></div>)}
        </div>)}
      {last !== undefined && last.by === pur.me && !used && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act({ type: "pur-req-undo", id: r.id,
              by: pur.me }, say("req.undone"))}>
            {say("act.takeBackDecision")}</button></div>)}
      {r.state === "declined" && <p className={s.note}>
        {say("req.declinedNote")}</p>}
      {r.state === "signed-off" && !used && (
        <div className={s.form}>
          <p className={s.note}>{say("req.signedNote")}</p>
          {pur.can.buy && <div className={s.actions}>
            <a className={`${b.btn} ${b.primary}`} href={hrefOf("purchase",
              "rfq", "new", "from", r.id)}>{say("req.toRfq")}</a>
            <a className={`${b.btn} ${b.secondary}`} href={hrefOf(
              "purchase", "orders", "new", "from", `req:${r.id}`)}>
              {say("req.toOrder")}</a>
          </div>}
        </div>)}
    </Page>
  );
}
