import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { acct, tryNum } from "./ops-util";
import { ABSORBED, FINISHED, WIP } from "./postings";
import type { Order } from "./model";
import type { Mfg } from "./useMfg";
import { goodQty, scrapQty } from "./world";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

/** Receive finished goods, record scrap, record rework. */
export function FinishBox(p: { st: Mfg; ord: Order; day: string;
  dayOk: boolean }) {
  const { st, ord } = p;
  const { say, m } = st;
  const toast = useToast();
  const left = ord.qty - goodQty(m, ord.id) - scrapQty(m, ord.id);
  const allDone = ord.ops.every((x) => x.state === "done");
  const [rq, setRq] = useState(String(Math.max(left, 0)));
  const [sq, setSq] = useState("");
  const [why, setWhy] = useState("");
  const [wq, setWq] = useState("");
  const [wm, setWm] = useState("");
  const [wc, setWc] = useState(m.centres[0]?.id ?? "");
  const [ww, setWw] = useState("");
  const r = tryNum(rq);
  const sc = tryNum(sq);
  const rn = tryNum(wq);
  const mi = tryNum(wm);
  const ok = p.dayOk && st.canWork;
  const say2 = (k: "ord.fin.rcvToast" | "ord.fin.scrapToast" |
    "ord.fin.reworkToast"): void => toast.show(say(k));
  return (
    <section className={o.box} aria-label={say("ord.fin.title")}>
      <h2 className={s.h2}>{say("ord.fin.title")}</h2>
      <p className={s.muted}>{say("ord.fin.left", { n: st.num(left) })}</p>
      <div className={o.inline}>
        <label className={s.field}>{say("ord.fin.rcvQty")}
          <input value={rq} inputMode="numeric" dir="ltr"
            onChange={(e) => setRq(e.target.value)} /></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!ok || !allDone || r === null || r < 1 || r > left}
          onClick={() => { if (r === null) return;
            st.act({ type: "mfg-receive", id: ord.id, qty: r,
              date: p.day, by: st.me }); say2("ord.fin.rcvToast"); }}>
          {say("ord.fin.rcv")}</button>
      </div>
      {!allDone && <p className={s.muted}>{say("ord.fin.needOps")}</p>}
      <p className={o.books}>{say("ord.books", { dr: acct(st, FINISHED),
        cr: acct(st, WIP) })}</p>
      <div className={o.inline}>
        <label className={s.field}>{say("ord.fin.scrapQty")}
          <input value={sq} inputMode="numeric" dir="ltr"
            onChange={(e) => setSq(e.target.value)} /></label>
        <label className={s.field}>{say("ord.fin.reason")}
          <input value={why} onChange={(e) => setWhy(e.target.value)} />
        </label>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={!ok || sc === null || sc < 1 || sc > left ||
            why.trim() === ""} onClick={() => { if (sc === null) return;
            st.act({ type: "mfg-scrap", id: ord.id, qty: sc, reason: why,
              date: p.day, by: st.me }); say2("ord.fin.scrapToast");
            setSq(""); setWhy(""); }}>{say("ord.fin.scrap")}</button>
      </div>
      <p className={s.muted}>{say("ord.fin.scrapNote")}</p>
      <div className={o.inline}>
        <label className={s.field}>{say("ord.fin.reworkQty")}
          <input value={wq} inputMode="numeric" dir="ltr"
            onChange={(e) => setWq(e.target.value)} /></label>
        <label className={s.field}>{say("ord.fin.minutes")}
          <input value={wm} inputMode="numeric" dir="ltr"
            onChange={(e) => setWm(e.target.value)} /></label>
        <label className={s.field}>{say("ord.fin.centre")}
          <select value={wc} onChange={(e) => setWc(e.target.value)}>
            {m.centres.map((c) => <option key={c.id} value={c.id}>
              {c.code} {st.lang === "ar" && c.nameAr !== "" ? c.nameAr
                : c.name}</option>)}
          </select></label>
        <label className={s.field}>{say("ord.fin.reason")}
          <input value={ww} onChange={(e) => setWw(e.target.value)} />
        </label>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          disabled={!ok || rn === null || rn < 1 || rn > ord.qty ||
            mi === null || mi < 1 || ww.trim() === "" || wc === ""}
          onClick={() => { if (rn === null || mi === null) return;
            st.act({ type: "mfg-rework", id: ord.id, qty: rn,
              minutes: mi, wcId: wc, reason: ww, date: p.day,
              by: st.me }); say2("ord.fin.reworkToast");
            setWq(""); setWm(""); setWw(""); }}>
          {say("ord.fin.rework")}</button>
      </div>
      <p className={o.books}>{say("ord.books", { dr: acct(st, WIP),
        cr: acct(st, ABSORBED) })}</p>
    </section>
  );
}
