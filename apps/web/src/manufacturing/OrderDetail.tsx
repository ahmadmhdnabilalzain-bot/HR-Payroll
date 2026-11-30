import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { ClosePanel } from "./ClosePanel";
import { crumb, Method, Page, Tabs, WhyLine } from "./Bits";
import { FinishBox } from "./FinishBox";
import { MaterialTable } from "./MaterialTable";
import { OpsTable } from "./OpsTable";
import { OrderHistory } from "./OrderHistory";
import { ReleaseForm } from "./ReleaseForm";
import { isLate } from "./ops-util";
import { whyDate } from "./rules";
import type { Mfg } from "./useMfg";
import { goodQty, orderOf, partOf, scrapQty } from "./world";
import type { WordKey } from "./words";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

/** `#/mfg/orders/<id>`: one order, whatever its state. */
export function OrderDetail(p: { st: Mfg; id: string }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const [day, setDay] = useState(st.today);
  const ord = orderOf(m, p.id);
  if (ord === undefined) {
    return (
      <Page title={say("ord.gone.title")}>
        <Tabs at="orders" say={say} />
        {crumb(st, "ord.back", ["orders"])}
        <p className={s.muted}>{say("ord.gone")}</p>
      </Page>);
  }
  const part = partOf(m, ord.partId);
  const open = ord.state === "released" || ord.state === "inprogress";
  const dayWhy = whyDate(st.state.ledgerLog, day);
  const touched = m.issues.some((x) => x.orderId === ord.id) ||
    m.opLogs.some((x) => x.orderId === ord.id) ||
    m.receipts.some((x) => x.orderId === ord.id) ||
    m.scraps.some((x) => x.orderId === ord.id);
  const facts: [WordKey, string][] = [
    ["ord.f.part", part === undefined ? "" : `${part.code} ` +
      st.nameOf(part)],
    ["ord.f.qty", st.num(ord.qty)], ["ord.f.start", st.day(ord.start)],
    ["ord.f.due", st.day(ord.due)],
    ["ord.f.good", st.num(goodQty(m, ord.id))],
    ["ord.f.scrapped", st.num(scrapQty(m, ord.id))]];
  return (
    <Page title={say("ord.page", { no: ord.number })}>
      <Tabs at="orders" say={say} />
      <Method say={say} />
      {crumb(st, "ord.back", ["orders"])}
      <p>
        <span className={o.state} data-state={ord.state}>
          {say(`ord.s.${ord.state}` as WordKey)}</span>
        {isLate(ord, st.today) && <span className={o.late}>
          {" "}{say("ord.late")}</span>}
        {ord.source === "mrp" && <span className={s.muted}>
          {" "}{say("ord.fromMrp")}</span>}
      </p>
      <dl className={o.facts}>
        {facts.map(([k, v]) => <div key={k}><dt>{say(k)}</dt>
          <dd>{v}</dd></div>)}
      </dl>
      {ord.note !== "" && <p className={s.muted}>{ord.note}</p>}
      {st.canWork && ord.state === "draft" && <div className={s.actions}>
        <a className={`${b.btn} ${b.quiet}`}
          href={hrefOf("mfg", "orders", ord.id, "edit")}>
          {say("ord.edit")}</a>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => { st.act({ type: "mfg-mo-cancel", id: ord.id,
            by: st.me }); toast.show(say("ord.cancelled")); }}>
          {say("ord.cancelOrder")}</button>
      </div>}
      {ord.state === "draft" && st.canWork &&
        <ReleaseForm st={st} ord={ord} />}
      {open && <>
        <label className={s.field}>{say("ord.day")}
          <input type="date" value={day} dir="ltr"
            onChange={(e) => setDay(e.target.value)} /></label>
        <WhyLine why={dayWhy} say={say} />
        <MaterialTable st={st} ord={ord} day={day} dayOk={dayWhy === null} />
        <OpsTable st={st} ord={ord} day={day} dayOk={dayWhy === null} />
        <FinishBox st={st} ord={ord} day={day} dayOk={dayWhy === null} />
      </>}
      {(open || ord.state === "done") && <ClosePanel st={st} ord={ord}
        day={day} />}
      {st.canWork && ord.state === "released" && !touched &&
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => { st.act({ type: "mfg-mo-unrelease",
              id: ord.id, by: st.me }); toast.show(say("ord.unreleased"));
            }}>{say("ord.unrelease")}</button></div>}
      {ord.state !== "draft" && <OrderHistory st={st} ord={ord} />}
      {ord.state === "cancelled" && <p className={s.muted}>
        {say("ord.cancelledNote")}</p>}
      <p><a href={hrefOf("mfg", "costing", ord.id)}>
        {say("ord.seeCost")}</a></p>
    </Page>
  );
}

