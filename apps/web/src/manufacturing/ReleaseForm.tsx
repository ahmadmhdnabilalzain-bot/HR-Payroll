import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { WhyLine } from "./Bits";
import { lineNeed } from "./math/bom";
import type { Order } from "./model";
import { whyDate } from "./rules";
import type { Mfg } from "./useMfg";
import { activeBom, freeQty, needsOf, partOf } from "./world";
import o from "./mfg-ops.module.css";
import s from "./mfg.module.css";

/** The alternative to start with for each group: the first listed
 * whose free stock covers the need, else the first listed. */
function defaults(st: Mfg, ord: Order): Record<string, string> {
  const bom = activeBom(st.m, ord.partId);
  const out: Record<string, string> = {};
  if (bom === null) return out;
  for (const l of bom.lines) {
    if (l.altGroup === "" || out[l.altGroup] !== undefined) continue;
    const group = bom.lines.filter((x) => x.altGroup === l.altGroup);
    const hit = group.find((x) => freeQty(st.m, x.partId) >=
      lineNeed(x, ord.qty));
    out[l.altGroup] = (hit ?? l).partId;
  }
  return out;
}

/** Release a draft: choose alternatives, see what will be reserved
 * and what is short, then release on a day. */
export function ReleaseForm(p: { st: Mfg; ord: Order }) {
  const { st, ord } = p;
  const { say, m } = st;
  const toast = useToast();
  const bom = activeBom(m, ord.partId);
  const [choose, setChoose] = useState(() => defaults(st, ord));
  const [date, setDate] = useState(st.today);
  const groups = bom === null ? [] : [...new Set(bom.lines
    .map((l) => l.altGroup).filter((g) => g !== ""))];
  const needs = needsOf(m, ord.partId, ord.qty, choose);
  const dayWhy = whyDate(st.state.ledgerLog, date);
  const ok = bom !== null && dayWhy === null;
  const release = (): void => {
    if (!ok) return;
    st.act({ type: "mfg-mo-release", id: ord.id, choose, date,
      by: st.me });
    toast.show(say("ord.rel.done"));
  };
  return (
    <section className={o.box} aria-label={say("ord.rel.title")}>
      <h2 className={s.h2}>{say("ord.rel.title")}</h2>
      <p className={s.muted}>{say("ord.rel.intro")}</p>
      {bom === null && <p className={s.error} role="alert">
        {say("ord.rel.noBom")}</p>}
      {groups.map((g) => (
        <label key={g} className={s.field}>
          {say("ord.rel.alt", { group: g })}
          <select value={choose[g] ?? ""} onChange={(e) =>
            setChoose({ ...choose, [g]: e.target.value })}>
            {bom?.lines.filter((l) => l.altGroup === g).map((l) => {
              const part = partOf(m, l.partId);
              return <option key={l.id} value={l.partId}>
                {part?.code} {part === undefined ? "" : st.nameOf(part)}
                {" "}({say("ord.rel.free", { n: st.num(freeQty(m,
                  l.partId)) })})</option>;
            })}
          </select></label>))}
      <table className={s.table}>
        <thead><tr><th>{say("ord.c.part")}</th>
          <th className={s.num}>{say("ord.c.reserve")}</th>
          <th className={s.num}>{say("ord.c.free")}</th>
          <th>{say("ord.c.status")}</th></tr></thead>
        <tbody>
          {needs.map((n) => {
            const part = partOf(m, n.partId);
            const free = freeQty(m, n.partId);
            return (
              <tr key={n.partId}>
                <td>{part?.code} {part === undefined ? ""
                  : st.nameOf(part)}</td>
                <td className={s.num}>{st.num(n.qty)}</td>
                <td className={s.num}>{st.num(free)}</td>
                <td>{free >= n.qty ? say("ord.rel.enough")
                  : <span className={o.late}>{say("ord.rel.short", {
                    n: st.num(n.qty - free) })}</span>}</td>
              </tr>);
          })}
        </tbody>
      </table>
      <label className={s.field}>{say("ord.rel.date")}
        <input type="date" value={date} dir="ltr"
          onChange={(e) => setDate(e.target.value)} /></label>
      <WhyLine why={dayWhy} say={say} />
      {st.canWork && <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!ok} onClick={release}>{say("ord.rel.go")}</button>
      </div>}
    </section>
  );
}
