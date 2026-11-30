import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt } from "./Bits";
import type { Order } from "./model";
import { whyDate } from "./rules";
import type { Mfg } from "./useMfg";
import { partOf } from "./world";
import s from "./mfg.module.css";
import type { WordKey } from "./words";

type Kind = "issue" | "receipt" | "oplog" | "scrap";
interface Ev { id: string; kind: Kind; date: string; text: string;
  value: number | null; seed: boolean }

/** Every recorded step of an order by date, each with a take-back. */
export function OrderHistory(p: { st: Mfg; ord: Order }) {
  const { st, ord } = p;
  const { say, m } = st;
  const toast = useToast();
  const live = ord.state === "released" || ord.state === "inprogress";
  const evs: Ev[] = [];
  for (const i of m.issues.filter((x) => x.orderId === ord.id)) {
    const part = partOf(m, i.partId);
    evs.push({ id: i.id, kind: "issue", date: i.date, seed: i.seed,
      text: say(i.qty < 0 ? "ord.h.return" : "ord.h.issue", {
        n: st.num(Math.abs(i.qty)), part: part?.code ?? i.partId }),
      value: i.value });
  }
  for (const l of m.opLogs.filter((x) => x.orderId === ord.id)) {
    const key: WordKey = l.kind === "sub" ? "ord.h.sub"
      : l.kind === "rework" ? "ord.h.rework" : "ord.h.op";
    evs.push({ id: l.id, kind: "oplog", date: l.date, seed: l.seed,
      text: say(key, { seq: l.seq, n: st.num(l.minutes) }),
      value: l.labour + l.overhead + l.fee });
  }
  for (const r of m.receipts.filter((x) => x.orderId === ord.id)) {
    evs.push({ id: r.id, kind: "receipt", date: r.date, seed: r.seed,
      text: say("ord.h.receipt", { n: st.num(r.qty) }), value: r.value });
  }
  for (const x of m.scraps.filter((y) => y.orderId === ord.id &&
    y.kind === "scrap")) {
    evs.push({ id: x.id, kind: "scrap", date: x.date, seed: ord.seed,
      text: say("ord.h.scrap", { n: st.num(x.qty), why: x.reason }),
      value: null });
  }
  evs.sort((a, c) => a.date.localeCompare(c.date) ||
    a.id.localeCompare(c.id));
  return (
    <section aria-label={say("ord.h.title")}>
      <h2 className={s.h2}>{say("ord.h.title")}</h2>
      {evs.length === 0 && <p className={s.muted}>{say("ord.h.none")}</p>}
      <ul className={s.rows}>
        {evs.map((e) => {
          const can = st.canWork && live && !e.seed &&
            whyDate(st.state.ledgerLog, e.date) === null;
          return (
            <li key={`${e.kind}:${e.id}`} className={s.row}>
              <div className={s.rowMain}>
                <span>{e.text}</span>
                <span className={s.muted}>{st.day(e.date)}</span>
              </div>
              <div className={s.rowSide}>
                {e.value !== null && <Amt n={e.value} />}
                {st.canWork && live && !e.seed && <button type="button"
                  className={`${b.btn} ${b.quiet}`} disabled={!can}
                  onClick={() => { st.act({ type: "mfg-undo", kind: e.kind,
                    id: e.id, by: st.me });
                  toast.show(say("ord.h.undone")); }}>
                  {say("ord.h.undo")}</button>}
              </div>
            </li>);
        })}
      </ul>
    </section>
  );
}
