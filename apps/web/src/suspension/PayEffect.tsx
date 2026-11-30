import { useState } from "react";
import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { formatMoney, formatMonth } from "../i18n/format";
import { amountsHidden } from "../ui/mask";
import { Money } from "../ui/Money";
import { DownloadData } from "../ui/DownloadData";
import { nextMonth, suspensionPayEffect } from "./effect";
import { explainEffect } from "./explain";
import { useS } from "./text";
import { MODE_KEY } from "./words";
import s from "./suspension.module.css";

/** The months to choose from: the first suspended month to the demo's
 * own month (at most two years). */
function months(from: string, to: string): string[] {
  const out = [from];
  while (out.length < 24 && out[out.length - 1]! < to) {
    out.push(nextMonth(out[out.length - 1]!));
  }
  return out;
}

/**
 * The pay effect of a person's suspensions for a month, worked from the
 * monthly gross held for them and the client's policy. A figure only:
 * not applied to the pay run. HR and the General manager read it.
 */
export function PayEffect(p: { employeeId: string; start: string }) {
  const x = useS();
  const { lang } = useLocale();
  const { data, state } = useDemo();
  const last = data.people.asOf.slice(0, 7);
  const first = p.start.slice(0, 7);
  const list = months(first, last > first ? last : first);
  const [month, setMonth] = useState(list[list.length - 1] ?? first);
  const slip = data.people.payslip(p.employeeId);
  const name = data.people.person(p.employeeId)?.name[lang] ?? "";
  const e = slip === null ? null : suspensionPayEffect(state, p.employeeId,
    month, slip.grossFils);
  const held = e?.mode === "hold";
  const sheet = e === null ? [] : [{ name: x("peSheet"),
    title: x("peSheet"), subtitle: `${name} · ${month}`,
    header: [x("peMonth"), x("peDays"), x("peDaily"), x("peGross"),
      held ? x("peHeld") : x("peReduction")],
    rows: [[month, e.days, formatMoney(e.daily, lang),
      formatMoney(e.gross, lang),
      formatMoney(held ? e.held : e.reduction, lang)]],
    money: [2, 3, 4] }];
  return (
    <div className={s.block} data-testid="susp-effect">
      <h2 className={s.h2}>{x("peTitle")}</h2>
      <p className={s.muted}>{x("peLede", { version:
        state.suspPolicy.version, mode: x(MODE_KEY[state.suspPolicy.mode]) })}
      </p>
      <div className={s.field}>
        <label className={s.label} htmlFor="susp-month">{x("peMonth")}</label>
        <select id="susp-month" className={s.input} value={month}
          onChange={(ev) => setMonth(ev.target.value)}>
          {list.map((m) => (
            <option key={m} value={m}>{formatMonth(m, lang)}</option>))}
        </select>
      </div>
      {e === null ? <p className={s.muted}>{x("peNoGross")}</p> : (
        <>
          <dl className={s.facts}>
            <dt>{x("peGross")}</dt>
            <dd><Explainable explanation={explainEffect(x, name, e,
              "gross")}><Money value={e.gross} size="sm" /></Explainable>
            </dd>
            <dt>{x("peDays")}</dt>
            <dd data-testid="susp-days">{e.days}</dd>
            <dt>{x("peDaily")}</dt>
            <dd><Explainable explanation={explainEffect(x, name, e,
              "daily")}><Money value={e.daily} size="sm" /></Explainable>
            </dd>
            <dt>{held ? x("peHeld") : x("peReduction")}</dt>
            <dd data-testid="susp-effect-figure">
              <Explainable explanation={explainEffect(x, name, e,
                "effect")}>
                <Money value={held ? e.held : e.reduction} size="sm" />
              </Explainable></dd>
          </dl>
          {e.days === 0 && <p className={s.muted}>{x("peNoDays")}</p>}
          <div className={s.row}>
            <DownloadData source={sheet} filename={x("peFile")}
              blocked={amountsHidden(state)} />
          </div>
        </>)}
    </div>
  );
}
