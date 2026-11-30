import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { crumb, Method, Page, Tabs } from "./Bits";
import { isMade, orderOf } from "./world";
import { tryNum } from "./ops-util";
import type { Mfg } from "./useMfg";
import s from "./mfg.module.css";

/** `#/mfg/orders/new` and the edit of a draft: part, quantity, days. */
export function OrderForm(p: { st: Mfg; id: string }) {
  const { st } = p;
  const { say, m } = st;
  const toast = useToast();
  const was = p.id === "" ? undefined : orderOf(m, p.id);
  const made = m.parts.filter(isMade);
  const [partId, setPartId] = useState(was?.partId ?? made[0]?.id ?? "");
  const [qty, setQty] = useState(was === undefined ? "" : String(was.qty));
  const [start, setStart] = useState(was?.start ?? st.today);
  const [due, setDue] = useState(was?.due ?? st.today);
  const [note, setNote] = useState(was?.note ?? "");
  const n = tryNum(qty);
  const ok = n !== null && n >= 1 && start <= due && partId !== "" &&
    start !== "" && due !== "" && (was === undefined ||
      was.state === "draft");
  const save = (): void => {
    if (!ok || n === null) return;
    if (was === undefined) {
      st.act({ type: "mfg-mo-add", partId, qty: n, start, due, note,
        by: st.me, on: st.today });
      toast.show(say("ord.saved"));
      navigate("mfg", "orders");
    } else {
      st.act({ type: "mfg-mo-edit", id: was.id, qty: n, start, due, note,
        by: st.me });
      toast.show(say("ord.saved"));
      navigate("mfg", "orders", was.id);
    }
  };
  return (
    <Page title={say(was === undefined ? "ord.new.title"
      : "ord.edit.title")}>
      <Tabs at="orders" say={say} />
      <Method say={say} />
      {crumb(st, "ord.back", ["orders"])}
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        <label className={s.field}>{say("ord.f.part")}
          <select value={partId} disabled={was !== undefined}
            onChange={(e) => setPartId(e.target.value)}>
            {made.map((x) => <option key={x.id} value={x.id}>
              {x.code} {st.nameOf(x)}</option>)}
          </select></label>
        <label className={s.field}>{say("ord.f.qty")}
          <input value={qty} inputMode="numeric" dir="ltr"
            onChange={(e) => setQty(e.target.value)} /></label>
        <label className={s.field}>{say("ord.f.start")}
          <input type="date" value={start} dir="ltr"
            onChange={(e) => setStart(e.target.value)} /></label>
        <label className={s.field}>{say("ord.f.due")}
          <input type="date" value={due} dir="ltr"
            onChange={(e) => setDue(e.target.value)} /></label>
        <label className={s.field}>{say("ord.f.note")}
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        {!ok && qty !== "" && <p className={s.error} role="alert">
          {say("why.refused")}</p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!ok || !st.canWork}>{say("ord.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("mfg", "orders", ...(was === undefined ? []
              : [was.id]))}>{say("ord.cancel")}</a>
        </div>
      </form>
    </Page>
  );
}
