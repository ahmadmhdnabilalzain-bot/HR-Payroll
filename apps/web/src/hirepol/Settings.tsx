import { CHAIN_IDS } from "../payrun/flow/chain";
import { useToast } from "../ui/Toast";
import h from "../people/hiring/hiring.module.css";
import { isChainId } from "./model";
import { useHirePol } from "./useHirePol";

/**
 * The client's two hiring settings, on Setup, Who signs off what: who
 * signs off a hiring request (the chain) and whether a post draft
 * names the nationality asked. HR and the General Manager read them,
 * the General Manager changes them, each change is audited. A request
 * already raised keeps the chain it was raised under.
 */
export function HireSettings() {
  const o = useHirePol();
  const { say, pol, seat } = o;
  const toast = useToast();
  const gm = seat === "gm";
  return (
    <section className={h.group} aria-labelledby="hs-title">
      <h2 id="hs-title" className={h.section}>{say("set.title")}</h2>
      <p className={h.quiet}>{say("set.sub")}</p>
      <label className={h.field}>
        <span>{say("set.chain")}</span>
        <select value={pol.chain} disabled={!gm} onChange={(e) => {
          if (!isChainId(e.target.value)) return;
          o.act({ type: "hp-chain", chain: e.target.value, by: o.me,
            on: o.stamp() });
          toast.show(say("set.saved"));
        }}>
          {CHAIN_IDS.map((c) => (
            <option key={c} value={c}>{say(`chain.${c}`)}</option>))}
        </select>
      </label>
      <label className={h.field}>
        <span>{say("set.nat")}</span>
        <select value={pol.showNationality ? "on" : "off"} disabled={!gm}
          onChange={(e) => {
            o.act({ type: "hp-nationality", show: e.target.value === "on",
              by: o.me, on: o.stamp() });
            toast.show(say("set.saved"));
          }}>
          <option value="off">{say("set.natOff")}</option>
          <option value="on">{say("set.natOn")}</option>
        </select>
        <small>{say("set.natHelp")}</small>
      </label>
      {!gm && <p className={h.quiet}>{say("set.gmOnly")}</p>}
      {pol.log.length > 0 && (
        <ul className={h.list} aria-label={say("set.log")}>
          {pol.log.filter((x) => x.what === "chain" ||
            x.what === "nationality").slice(-5).map((x) => (
            <li key={x.seq}>{say(`log.${x.what}`, { name: o.who(x.by),
              date: o.day(x.on) })}</li>))}
        </ul>
      )}
    </section>
  );
}
