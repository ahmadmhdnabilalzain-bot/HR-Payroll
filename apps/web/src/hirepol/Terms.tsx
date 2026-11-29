import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { requestHref, type RequestNow } from "../people/hiring/model";
import h from "../people/hiring/hiring.module.css";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import {
  ALLOWANCES,
  NATIONALITIES,
  chainOfExtras,
  needsFinance,
  packageTotal,
  waitsFor,
} from "./model";
import { useHirePol, type HirePolApi } from "./useHirePol";

const fil = (n: number) => fils(BigInt(n));

/** "Waiting for Finance", "Checked by Maha, 27 October", or nothing. */
export function ChainLine(p: { o: HirePolApi; r: RequestNow }) {
  const { o, r } = p;
  const chain = chainOfExtras(r.extras);
  const check = o.pol.checks[r.id];
  if (!needsFinance(chain)) return <p>{o.say(`chain.${chain}`)}</p>;
  const wait = waitsFor(r.status, chain, check !== undefined);
  return (
    <>
      <p>{o.say(`chain.${chain}`)}</p>
      <p className={h.quiet} role="status">
        {check !== undefined
          ? o.say("terms.checked", { name: o.who(check.by),
            date: o.day(check.on) })
          : wait === "finance" ? o.say("terms.waitFinance")
            : o.say("terms.notYet")}</p>
    </>
  );
}

/** The Finance seat's check, and taking it back. */
function CheckBar(p: { o: HirePolApi; r: RequestNow }) {
  const { o, r } = p;
  const toast = useToast();
  const check = o.pol.checks[r.id];
  const may = o.seat === "finance" && needsFinance(chainOfExtras(r.extras));
  if (!may) return null;
  if (check !== undefined) {
    return check.by !== o.me ? null : (
      <div className={h.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={r.status !== "with-gm"} onClick={() => {
            o.act({ type: "hp-check-undo", requestId: r.id, by: o.me });
            toast.show(o.say("terms.undone"));
          }}>{o.say("terms.undo")}</button>
      </div>);
  }
  return (
    <div className={h.actions}>
      <button type="button" className={`${b.btn} ${b.primary}`}
        disabled={r.status !== "with-gm"} onClick={() => {
          o.act({ type: "hp-check", requestId: r.id, by: o.me,
            on: o.stamp() });
          toast.show(o.say("terms.done"));
        }}>{o.say("terms.check")}</button>
      {r.status !== "with-gm" && (
        <span className={h.quiet}>{o.say("terms.notYetAtGm")}</span>)}
    </div>
  );
}

/**
 * The tab on a hiring request: what the package, the years and the
 * nationality asked are, who signs it off and where it stands, and the
 * post draft once it is signed off. The post never carries the package.
 */
export function Terms(p: { r: RequestNow }) {
  const o = useHirePol();
  const { r, } = p;
  const x = r.extras;
  const nat = NATIONALITIES.find((n) => n[0] === x?.nationality);
  const signed = ["open", "on-hold", "filled"].includes(r.status);
  return (
    <div className={h.stack}>
      {x === null ? <p className={h.quiet}>{o.say("terms.none")}</p> : (
        <ul className={h.list} aria-label={o.say("terms.title")}>
          {ALLOWANCES.map((k) => (
            <li key={k}>{o.say(`pkg.${k}`)}:{" "}
              <Money value={fil(x.pkg[k])} size="sm" /></li>))}
          <li>{o.say("pkg.total")}:{" "}
            <Money value={fil(packageTotal(x.pkg))} size="sm" /></li>
          <li>{o.say("terms.years")}: {x.yearsMin}</li>
          <li>{o.say("terms.nat")}: {nat === undefined ? ""
            : o.lang === "ar" ? nat[2] : nat[1]}</li>
          <li>{o.say("terms.headcount")}: {r.headcount}</li>
          {x.reasonNote !== "" && (
            <li>{o.say("terms.reason")}: {x.reasonNote}</li>)}
        </ul>
      )}
      <h3>{o.say("terms.chain")}</h3>
      <ChainLine o={o} r={r} />
      <CheckBar o={o} r={r} />
      {signed && r.requisitionId !== null && (
        <p><a href={hrefOf("people", "recruiting", "requisitions",
          r.requisitionId)}>{o.say("terms.post")}</a></p>)}
      {signed && r.requisitionId === null && x !== null && (
        <p className={h.quiet}>{o.say("terms.postSoon")}</p>)}
      <p><a href={requestHref(r.id)}>{o.say("terms.back")}</a></p>
    </div>
  );
}
