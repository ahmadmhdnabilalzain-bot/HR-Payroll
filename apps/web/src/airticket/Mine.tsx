import { fils } from "@payroll/engine";
import { useState } from "react";
import { Explainable, type Explanation } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { parseAmountInput } from "../i18n/amount-input";
import b from "../ui/button.module.css";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { Guide, PageHead } from "../ui/templates";
import { travelRows } from "../people/requests/model";
import { accruedExplain, availableExplain } from "./explain";
import { atPositionOf, atVisible } from "./logic";
import { Guard, StateWord, useDay } from "./Parts";
import { useW } from "./words";
import s from "./airticket.module.css";

/** My air ticket, or (HR, a manager) one person's, read-only. */
export function Mine(p: { personId: string | null }) {
  const w = useW();
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const id = p.personId ?? me;
  const own = id === me;
  const name = data.people.person(id)?.name.en ?? id;
  const title = own ? w("mineTitle") : w("personTitle", { name });
  return (
    <Guard title={title}>
      {atVisible(data, state).includes(id) ? <Body id={id} own={own}
        title={title} /> : <Out title={title} />}
    </Guard>
  );
}

function Out(p: { title: string }) {
  const w = useW();
  return (
    <div className={s.frame}>
      <PageHead title={p.title} />
      <p className={s.muted}>{w("outside")}</p>
    </div>
  );
}

function Body(p: { id: string; own: boolean; title: string }) {
  const w = useW();
  const day = useDay();
  const { data, state } = useDemo();
  const pos = atPositionOf(data, state, p.id);
  const name = data.people.person(p.id)?.name.en ?? p.id;
  const claims = state.atClaims.filter((c) => c.employeeId === p.id);
  const lede = p.own ? w("mineLede") : "";
  if (pos === null) {
    return (
      <div className={s.frame}>
        <PageHead title={p.title} lede={lede} />
        <Guide title={w("notCovered")} why={w("notCoveredWhy")}
          steps={[w("notCoveredS1"), w("notCoveredS2"),
            w("notCoveredS3")]} />
      </div>
    );
  }
  const t = pos.entitlement.terms;
  const bal = pos.balance;
  const fig = (label: string, v: typeof bal.available,
    ex?: Explanation) => (
    <div className={s.figure}>
      <span className={s.label}>{label}</span>
      <Explainable explanation={ex}>
        <Money value={v} size="lg" />
      </Explainable>
    </div>);
  return (
    <div className={s.frame}>
      <PageHead title={p.title} lede={lede} />
      <section className={s.figures} aria-label={w("available")}>
        {fig(w("available"), bal.available,
          availableExplain(w, name, p.id, pos))}
        {fig(w("accrued"), bal.accrual.accrued,
          accruedExplain(w, name, p.id, pos))}
        {fig(w("claimed"), bal.claimed)}
        {fig(w("pending"), bal.pending)}
        {t.forfeitAfterMonths !== null && fig(w("forfeited"),
          bal.forfeited)}
        {bal.cashInLieu !== null && fig(w("cashInLieu"),
          bal.cashInLieu)}
      </section>
      <section className={s.panel}>
        <dl className={s.list}>
          <div className={s.row}><dt>{w("nextDue")}</dt>
            <dd>{day(pos.nextDue)}</dd></div>
          <div className={s.row}><dt>{w("every")}</dt>
            <dd>{t.everyMonths}</dd></div>
          <div className={s.row}><dt>{w("cabin")}</dt>
            <dd>{w(t.cabin)}</dd></div>
          <div className={s.row}><dt>{w("route")}</dt>
            <dd>{t.route}</dd></div>
          <div className={s.row}><dt>{w("covered")}</dt>
            <dd>{w("coveredLine", { self: w(t.self ? "yes" : "no"),
              spouse: w(t.spouse ? "yes" : "no"), n: t.children })}</dd>
          </div>
          <div className={s.row}><dt>{w("start")}</dt>
            <dd>{day(pos.entitlement.start)}</dd></div>
          <div className={s.row}><dt>{w("source")}</dt>
            <dd>{pos.entitlement.source === "person" ? w("srcPerson")
              : w("srcGrade", { grade: data.people.person(p.id)?.grade
                ?? 0 })}</dd></div>
        </dl>
        <p className={s.muted}>{w("policyNote")}</p>
      </section>
      {p.own && !state.readOnly && <ClaimForm id={p.id}
        available={bal.available} />}
      <section>
        <h2 className={s.panelTitle}>{w("myClaims")}</h2>
        {claims.length === 0 ? <p className={s.muted}>{w("noClaims")}</p>
          : <ul className={s.list}>{claims.map((c) => (
            <li key={c.id} className={s.row}>
              <span className={s.cell}>
                <span className={s.name}>{c.route}</span>
                <span className={s.muted}>{day(c.date)}</span>
              </span>
              <Money value={fils(BigInt(c.amount))} size="sm" />
              <StateWord state={c.state} />
              {c.declineReason !== "" && <span className={s.muted}>
                <DeclineReason reason={c.declineReason} /></span>}
            </li>))}</ul>}
        <p className={s.muted}>
          <a href={hrefOf("airticket", "claims")}>{w("queueTitle")}</a>
        </p>
      </section>
    </div>
  );
}

function ClaimForm(p: { id: string; available: bigint }) {
  const w = useW();
  const toast = useToast();
  const { data, state, dispatch } = useDemo();
  const hidden = amountsHidden(state);
  const [date, setDate] = useState("");
  const [route, setRoute] = useState("");
  const [amount, setAmount] = useState("");
  const [file, setFile] = useState("");
  const [link, setLink] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const requests = travelRows(data, state).filter((r) =>
    r.employeeId === p.id);
  const send = (): void => {
    let f: bigint;
    try { f = parseAmountInput(amount); } catch { f = 0n; }
    if (date === "" || route.trim() === "" || f <= 0n) {
      setErr(w("claimBad"));
      return;
    }
    if (f > p.available) { setErr(w("claimOver")); return; }
    dispatch({ type: "at-claim", employeeId: p.id,
      by: personFor(data, state.role), on: data.people.asOf, date,
      route: route.trim(), amount: Number(f),
      fileName: file.trim() === "" ? null : file.trim(),
      requestId: link === "" ? null : link });
    setErr(null);
    setDate(""); setRoute(""); setAmount(""); setFile(""); setLink("");
    toast.show(w("claimSent"));
  };
  return (
    <form className={`${s.form} ${s.panel}`} onSubmit={(e) => {
      e.preventDefault();
      send();
    }}>
      <h2 className={s.panelTitle}>{w("claimTitle")}</h2>
      <label className={s.field}>{w("claimDate")}
        <input type="date" value={date}
          onChange={(e) => setDate(e.target.value)} /></label>
      <label className={s.field}>{w("claimRoute")}
        <input type="text" value={route}
          onChange={(e) => setRoute(e.target.value)} /></label>
      <label className={s.field}>{w("claimAmount")}
        <input type="text" inputMode="decimal" readOnly={hidden}
          value={hidden ? MONEY_MASK : amount}
          onChange={(e) => setAmount(e.target.value)} /></label>
      <label className={s.field}>{w("claimFile")}
        <input type="text" value={file}
          onChange={(e) => setFile(e.target.value)} /></label>
      <label className={s.field}>{w("claimLink")}
        <select value={link} onChange={(e) => setLink(e.target.value)}>
          <option value="">{w("claimNoLink")}</option>
          {requests.map((r) => <option key={r.id} value={r.id}>
            {r.id}</option>)}
        </select></label>
      {err !== null && <p role="alert" className={s.error}>{err}</p>}
      <button type="submit" className={`${b.btn} ${b.primary}`}>
        {w("claimSend")}</button>
    </form>
  );
}
