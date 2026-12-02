import { fils } from "@payroll/engine";
import { useState } from "react";
import { parseAmountInput } from "../i18n/amount-input";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { useTemp } from "./ctx";
import { mayAct, seesPay } from "./model";
import { Field, Pick } from "./parts";
import type { Worker } from "./state";
import s from "./tempstaff.module.css";

/** An hourly rate typed in dirhams, in whole fils; null when it is not
 * an amount above 0. */
export function rateOf(text: string): number | null {
  try {
    const v = Number(parseAmountInput(text));
    return v > 0 ? v : null;
  } catch { return null; }
}

function WorkerLine(p: { w: Worker }) {
  const { tx, state, on, by, dispatch, say } = useTemp();
  const w = p.w;
  const [rate, setRate] = useState("");
  const agency = state.tmpAgencies.find((a) => a.id === w.agencyId);
  const next = rateOf(rate);
  return (
    <li data-testid={`worker-${w.ref}`}>
      <Card container pad="md">
        <SectionHeader level={3} title={`${w.name} · ${w.ref}`} />
        <div className={s.row}>
          <StatusChip tone={w.active ? "positive" : "neutral"}>
            {tx(w.active ? "stActive" : "stNotActive")}</StatusChip>
        </div>
        <dl className={s.facts}>
          <dt>{tx("agency")}</dt><dd>{agency?.name ?? ""}</dd>
          <dt>{tx("trade")}</dt><dd>{w.trade}</dd>
          {seesPay(state) && (<>
            <dt>{tx("rate")}</dt>
            <dd><Money value={fils(BigInt(w.rateFils))} size="sm"
              tween={false} /></dd></>)}
        </dl>
        {mayAct(state) && (
          <div className={s.row}>
            <Field id={`rate-${w.id}`} label={tx("newRate")} value={rate}
              onChange={setRate} />
            <button type="button" disabled={next === null ||
              next === w.rateFils} className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              if (next === null) return;
              dispatch({ type: "tmp-worker-rate", id: w.id, rateFils: next,
                on, by });
              setRate("");
              say("toastRate");
            }}>{tx("changeRate")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => dispatch({ type: "tmp-worker-active",
                id: w.id, active: !w.active, on, by })}>
              {tx(w.active ? "markNotActive" : "markActive")}</button>
          </div>)}
      </Card>
    </li>
  );
}

function AddWorker() {
  const { tx, state, on, by, dispatch, say } = useTemp();
  const [name, setName] = useState("");
  const [agencyId, setAgencyId] = useState("");
  const [trade, setTrade] = useState("");
  const [rate, setRate] = useState("");
  const r = rateOf(rate);
  const ok = name.trim() !== "" && agencyId !== "" && trade.trim() !== ""
    && r !== null;
  return (
    <Card as="section" pad="md" container>
      <form className={s.fields} aria-label={tx("addWorker")}
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok || r === null) return;
          dispatch({ type: "tmp-worker-add", name, agencyId, trade,
            rateFils: r, on, by });
          say("toastWorker");
          setName(""); setTrade(""); setRate("");
        }}>
        <Field id="wk-name" label={tx("workerName")} value={name}
          onChange={setName} />
        <Pick id="wk-agency" label={tx("agency")} value={agencyId}
          onChange={setAgencyId} blank={tx("choose")}
          options={state.tmpAgencies.map((a) => ({ value: a.id,
            label: a.name }))} />
        <Field id="wk-trade" label={tx("trade")} value={trade}
          onChange={setTrade} />
        <Field id="wk-rate" label={tx("rateAgreed")} value={rate}
          onChange={setRate} hint="0.00" />
        <p className={`${s.muted} ${s.wide}`}>{tx("notEmployees")}</p>
        <div className={`${s.row} ${s.wide}`}>
          <button type="submit" disabled={!ok}
            className={`${b.btn} ${b.primary}`}>{tx("addWorker")}</button>
        </div>
      </form>
    </Card>
  );
}

/** `#/tempstaff/workers`: the temps agencies supply. Not employees. */
export function Workers() {
  const { tx, state } = useTemp();
  return (
    <div className={s.block}>
      <Card informational pad="md">
        <p className={s.body}>{tx("notEmployees")}</p>
      </Card>
      {state.tmpWorkers.length === 0 ? (
        <p className={s.muted} data-testid="temp-no-worker">
          {tx("noWorker")}</p>
      ) : (
        <ul className={s.list} data-testid="temp-workers">
          {state.tmpWorkers.map((w) => <WorkerLine key={w.id} w={w} />)}
        </ul>)}
      {mayAct(state) && state.tmpAgencies.length > 0 && <AddWorker />}
    </div>
  );
}
