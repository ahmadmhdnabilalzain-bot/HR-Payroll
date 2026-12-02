import { useState, type ReactNode } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { accountLabel } from "../payables/chart";
import { crumb, Page, Status, Tabs } from "./Bits";
import { LinesEditor, readLines, textOf, useListFilter, type LineText }
  from "./edit-req";
import { centreOk, qtyText } from "./lines-req";
import type { PurchaseState, Rfq } from "./model";
import { AwardForm, Comparison, InviteForm, QuoteForm, SupplierPick }
  from "./rfq-parts";
import { comparisonOf, rfqOfReq, rfqOrdered } from "./rfq-reduce";
import type { Pur } from "./usePur";
import { Empty, Guide } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import s from "../payables/payables.module.css";
import pc from "./purchase.module.css";

type Shown = Rfq["state"] | "ordered";
const FILTERS = ["all", "open", "awarded", "cancelled"] as const;

/** An RFQ's state as shown: "ordered" once an order stands on it. */
export const rfqShown = (p: PurchaseState, r: Rfq): Shown =>
  r.state === "awarded" && rfqOrdered(p, r.id) ? "ordered" : r.state;

const reqNumber = (p: PurchaseState, id: string | null): string =>
  id === null ? "" : p.requisitions.find((x) => x.id === id)?.number ?? "";

/** `#/purchase/rfq`: every request for quotes. */
export function RfqList(p: { pur: Pur }) {
  const { pur } = p;
  const { say } = pur;
  const f = useListFilter<(typeof FILTERS)[number]>("all");
  const rows = [...pur.p.rfqs].reverse().filter((r) =>
    (f.filter === "all" || r.state === f.filter) &&
    f.match(r.number, r.title, reqNumber(pur.p, r.reqId)));
  return (
    <Page title={say("rfq.title")}>
      <Tabs at="rfq" say={say} />
      <p className={s.muted}>{say("rfq.intro")}</p>
      {pur.can.buy && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("purchase", "rfq", "new")}>{say("rfq.add")}</a>
      </div>}
      <div className={`${b.seg} ${b.segWrap}`} role="group"
        aria-label={say("rfq.filter")}>
        {FILTERS.filter((x) => x === "all" || f.filter === x ||
          pur.p.rfqs.some((r) => r.state === x)).map((x) => (
          <button key={x} type="button" aria-pressed={f.filter === x}
            className={b.segItem}
            onClick={() => f.setFilter(x)}>{say(`rfq.f.${x}`)}</button>))}
      </div>
      <label className={s.field}>{say("rfq.search")}
        <input type="search" value={f.q} onChange={(e) =>
          f.setQ(e.target.value)} /></label>
      <p className={s.muted} aria-live="polite">{say("rfq.count",
        { n: rows.length })}</p>
      {rows.length === 0 && pur.p.rfqs.length === 0 && (
        <Guide title={say("rfq.none")} why={say("rfq.noneWhy")}
          steps={[say("rfq.noneS1"), say("rfq.noneS2"), say("rfq.noneS3")]}
          way={{ label: say("rfq.noneWay"),
            href: hrefOf("purchase", "requisitions") }} />)}
      {rows.length === 0 && pur.p.rfqs.length > 0 && (
        <Empty compact title={say("rfq.noneMatch")} />)}
      <ul className={pc.rows}>
        {rows.map((r) => {
          const st = rfqShown(pur.p, r);
          return (
            <Card as="li" key={r.id} variant="flat" pad="sm" container>
              <div className={s.rowMain}>
                <a href={hrefOf("purchase", "rfq", r.id)}>
                  <strong>{r.number}</strong> {r.title}</a>
                <span className={s.muted}>{say("rfq.rowMeta", {
                  n: r.supplierIds.length, q: r.quotes.length })}</span>
                {r.reqId !== null && <span className={s.muted}>
                  {say("rfq.fromReq", { n: reqNumber(pur.p, r.reqId) })}
                </span>}
              </div>
              <div className={s.rowSide}>
                <Status state={st} word={say(`rfq.s.${st}`)} />
              </div>
            </Card>);
        })}
      </ul>
    </Page>
  );
}

/** `#/purchase/rfq/new[/from/<reqId>]`: open a request for quotes. */
export function RfqForm(p: { pur: Pur; fromReq?: string }) {
  const { pur } = p;
  const { say } = pur;
  const toast = useToast();
  const req = p.fromReq === undefined ? undefined
    : pur.p.requisitions.find((x) => x.id === p.fromReq);
  const [title, setTitle] = useState(req?.title ?? "");
  const [centre, setCentre] = useState("");
  const [lines, setLines] = useState<LineText[]>(() => textOf([]));
  const [ids, setIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const head = (body: ReactNode) => (
    <Page title={say("rfq.newTitle")}>
      <Tabs at="rfq" say={say} />
      {crumb(pur, "rfq.back", ["rfq"])}
      {body}
    </Page>);
  if (!pur.can.buy) return head(<Card variant="tinted" tone="info">
    <p>{say("rfq.mayNot")}</p></Card>);
  const ready = req !== undefined && req.state === "signed-off" &&
    rfqOfReq(pur.p, req.id) === undefined && !pur.p.orders.some((o) =>
    o.reqId === req.id && o.state !== "cancelled");
  if (p.fromReq !== undefined && !ready) {
    return head(<Card variant="tinted" tone="attention">
      <p>{say("rfq.reqNotReady")}</p></Card>);
  }
  const read = readLines(lines, say);
  const save = (): void => {
    const errs = [
      ...(req === undefined && title.trim() === "" ? [say("rfq.v.title")]
        : []),
      ...(req === undefined && !centreOk(centre) ? [say("req.v.centre")]
        : []),
      ...(req === undefined ? read.errors : []),
      ...(ids.length === 0 ? [say("rfq.v.suppliers")] : [])];
    setErrors(errs);
    if (errs.length > 0) return;
    pur.act({ type: "pur-rfq-save", rfq: { id: "", reqId: req?.id ?? null,
      title, costCentre: req?.costCentre ?? centre,
      lines: req === undefined ? read.lines : [], supplierIds: ids },
    by: pur.me, on: pur.today });
    toast.show(say("rfq.saved"));
    navigate("purchase", "rfq", `rfq-${pur.p.next.rfq}`);
  };
  return head(
    <>
      <p className={s.muted}>{say("rfq.formIntro")}</p>
      <Card container><form className={s.form} noValidate onSubmit={(e) => {
        e.preventDefault(); save(); }}>
        <label className={s.field}>{say("rfq.fTitle")}
          <input value={title} maxLength={200} onChange={(e) =>
            setTitle(e.target.value)} /></label>
        {req !== undefined ? (
          <>
            <Card variant="tinted" tone="info">
              <p>{say("rfq.fromReqNote", { n: req.number })}</p></Card>
            <ul className={s.checks}>{req.lines.map((l) => <li key={l.id}>
              {l.description}, <span dir="ltr">{qtyText(l.qtyMilli)}</span>
            </li>)}</ul>
          </>
        ) : (
          <>
            <label className={s.field}>{say("req.fCentre")}
              <select value={centre} onChange={(e) =>
                setCentre(e.target.value)}>
                <option value="">{say("req.pick")}</option>
                {pur.centres.map((c) => <option key={c.id} value={c.id}>
                  {c.id}: {c.name}</option>)}
              </select></label>
            <LinesEditor pur={pur} lines={lines} onChange={setLines} />
          </>)}
        <SupplierPick pur={pur} value={ids} onChange={setIds} />
        {errors.length > 0 && <ul className={s.checks} role="alert">
          {errors.map((x) => <li key={x} className={s.error}>{x}</li>)}
        </ul>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={pur.pay === null}>{say("rfq.save")}</button>
          <a className={`${b.btn} ${b.quiet}`} href={hrefOf("purchase",
            "rfq")}>{say("cancel")}</a>
        </div>
      </form></Card>
    </>);
}

/** `#/purchase/rfq/<id>`: the quotes, the comparison and the award. */
export function RfqPage(p: { pur: Pur; id: string }) {
  const { pur } = p;
  const { say } = pur;
  const toast = useToast();
  const [why, setWhy] = useState("");
  const r = pur.p.rfqs.find((x) => x.id === p.id);
  if (r === undefined) {
    return <Page title={say("rfq.title")}><Tabs at="rfq" say={say} />
      {crumb(pur, "rfq.back", ["rfq"])}
      <Card variant="tinted" tone="attention">
        <p>{say("rfq.gone")}</p></Card></Page>;
  }
  const st = rfqShown(pur.p, r);
  const c = comparisonOf(r, pur.today);
  const open = r.state === "open" && pur.can.buy;
  const ordered = rfqOrdered(pur.p, r.id);
  const orders = pur.p.orders.filter((o) => o.rfqId === r.id);
  const req = pur.p.requisitions.find((x) => x.id === r.reqId);
  const name = (id: string | null): string => id === null ? ""
    : pur.supplier(id) || id;
  return (
    <Page title={say("rfq.heading", { n: r.number })}>
      <Tabs at="rfq" say={say} />
      {crumb(pur, "rfq.back", ["rfq"])}
      <div className={s.actions}>
        <Status state={st} word={say(`rfq.s.${st}`)} /></div>
      <Card variant="flat" informational>
      <ul className={s.where}>
        <li><strong>{say("rfq.fTitle")}</strong>{r.title}</li>
        <li><strong>{say("req.fCentre")}</strong>
          {pur.centre(r.costCentre)}</li>
        <li><strong>{say("rfq.madeBy")}</strong>{pur.who(r.by)},{" "}
          {pur.day(r.on)}</li>
        <li><strong>{say("rfq.invited")}</strong>
          {r.supplierIds.map(name).join(", ")}</li>
      </ul>
      </Card>
      <Card container><div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("req.thDesc")}</th>
            <th className={s.num}>{say("req.thQty")}</th>
            <th>{say("req.thAccount")}</th></tr></thead>
          <tbody>{r.lines.map((l) => <tr key={l.id}><td>{l.description}</td>
            <td className={s.num} dir="ltr">{qtyText(l.qtyMilli)}</td>
            <td>{accountLabel(l.account, pur.lang)}</td></tr>)}</tbody>
        </table>
      </div></Card>
      {open && <InviteForm pur={pur} r={r} />}
      <Card as="section" labelledBy="rfq-compare" container>
        <SectionHeader id="rfq-compare" title={say("rfq.compare")} />
        <Comparison pur={pur} r={r} c={c} />
      </Card>
      {open && <QuoteForm pur={pur} r={r} />}
      {open && r.quotes.length > 0 && <AwardForm pur={pur} r={r} c={c} />}
      {r.state === "awarded" && (
        <div className={s.form}>
          <Card variant="tinted" tone="positive">
            <p>{say("rfq.awardedNote", {
              name: name(r.awardedTo), who: pur.who(r.decidedBy),
              date: pur.day(r.decidedOn) })}</p></Card>
          {r.awardReason !== "" && <p className={s.muted}>
            {say("rfq.reasonWas", { r: r.awardReason })}</p>}
          {ordered ? <p className={s.muted}>{say("rfq.orderedNote")}</p>
            : pur.can.buy && <div className={s.actions}>
              <a className={`${b.btn} ${b.primary}`} href={hrefOf(
                "purchase", "orders", "new", "from", `rfq:${r.id}`)}>
                {say("rfq.toOrder")}</a>
              {r.decidedBy === pur.me && <button type="button"
                className={`${b.btn} ${b.quiet}`} onClick={() => {
                  pur.act({ type: "pur-rfq-unaward", id: r.id,
                    by: pur.me });
                  toast.show(say("rfq.unawarded"));
                }}>{say("rfq.unaward")}</button>}
            </div>}
        </div>)}
      {r.state === "cancelled" && <Card variant="tinted" tone="neutral">
        <p>{say("rfq.cancelledNote", { who: pur.who(r.decidedBy),
          date: pur.day(r.decidedOn), r: r.awardReason })}</p></Card>}
      {open && (
        <Card container><div className={s.form}>
          <label className={s.field}>{say("rfq.cancelWhy")}
            <input value={why} maxLength={300} onChange={(e) =>
              setWhy(e.target.value)} /></label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              disabled={why.trim().length < 3} onClick={() => {
                pur.act({ type: "pur-rfq-cancel", id: r.id, reason: why,
                  by: pur.me, on: pur.today });
                toast.show(say("rfq.cancelled"));
              }}>{say("rfq.cancel")}</button></div>
        </div></Card>)}
      {!pur.can.buy && <p className={s.muted}>{say("rfq.mayNot")}</p>}
      <Card as="section" labelledBy="rfq-where" container>
      <SectionHeader id="rfq-where" title={say("rfq.where")} />
      <ul className={s.where}>
        <li>{say("rfq.whereList")} <a href={hrefOf("purchase", "rfq")}>
          {say("rfq.title")}</a></li>
        {req !== undefined && <li>{say("rfq.whereReq")} <a href={hrefOf(
          "purchase", "requisitions", req.id)}>{req.number}</a></li>}
        {r.supplierIds.map((id) => <li key={id}>{say("rfq.whereSup")}{" "}
          <a href={hrefOf("payables", "suppliers", id)}>{name(id)}</a>
        </li>)}
        {orders.map((o) => <li key={o.id}>{say("rfq.whereOrder")} <a
          href={hrefOf("purchase", "orders", o.id)}>{o.number}</a></li>)}
        <li>{say("req.whereAudit")} <a href={hrefOf("reports", "audit")}>
          {say("req.auditLink")}</a></li>
      </ul>
      </Card>
    </Page>
  );
}
