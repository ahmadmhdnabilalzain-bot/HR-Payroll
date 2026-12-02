import { fils } from "@payroll/engine";
import { useState } from "react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { filsOfInput } from "../../pay/derive";
import { Button } from "../../ui/Button";
import { Money } from "../../ui/Money";
import { Card, SectionHeader } from "../../ui/kit";
import { useMaskText } from "../../ui/mask";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { useToast } from "../../ui/Toast";
import { CyclePick } from "./CyclePick";
import { bpFromText, percentText, whyBadTable, type Band } from "./model";
import { board } from "./source";
import { poolOf, tableOf } from "./state";
import s from "./payprop.module.css";
import { sayIn } from "./words";
import { useCycle, useStamp } from "./use";

const text = (bp: number): string => percentText(bp).replace("%", "");

/**
 * `#/talent-payprop/table`: the company's rating-to-percent table and
 * the budget pool of a cycle. HR and the General manager edit the
 * table; only the General manager sets the pool. Every change is
 * stored with who and when, is audited and can be undone.
 */
export function PayTable() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = sayIn(lang);
  const toast = useToast();
  const stamp = useStamp();
  const mask = useMaskText();
  const { choices, cycleId, setCycle } = useCycle();
  const table = tableOf(state);
  const [cells, setCells] = useState<Record<string, string>>({});
  const [bad, setBad] = useState(false);
  const [amount, setAmount] = useState("");
  const [poolBad, setPoolBad] = useState(false);
  const live = !state.readOnly;
  const gm = state.role === "gm";
  const cell = (b: Band, k: "minBp" | "defaultBp" | "maxBp"): string =>
    cells[`${b.rating}${k}`] ?? text(b[k]);
  const saveTable = (): void => {
    const bands = table.map((b) => ({ rating: b.rating,
      minBp: bpFromText(cell(b, "minBp")) ?? -1,
      defaultBp: bpFromText(cell(b, "defaultBp")) ?? -1,
      maxBp: bpFromText(cell(b, "maxBp")) ?? -1 }));
    if (bands.some((b) => b.minBp < 0 || b.defaultBp < 0 || b.maxBp < 0) ||
      whyBadTable(bands) !== null) return setBad(true);
    setBad(false);
    const id = state.nextPp;
    dispatch({ type: "payprop-table-set", bands, stamp });
    setCells({});
    toast.show(say("tableSaved"), () => dispatch({
      type: "payprop-table-undo", id }));
  };
  const savePool = (): void => {
    const v = filsOfInput(amount);
    if (v === null || v <= 0n) return setPoolBad(true);
    setPoolBad(false);
    const id = state.nextPp;
    dispatch({ type: "payprop-pool-set", cycleId, amount: v, stamp });
    setAmount("");
    toast.show(say("poolSaved"), () => dispatch({
      type: "payprop-pool-undo", id }));
  };
  const who = (id: string): string => data.employee(id).name.en;
  const log = [
    ...state.ppTable.map((e) => ({ id: e.id, undone: e.undone, by: e.by,
      on: e.on, line: say("log.table", { name: who(e.by),
        date: formatDate(e.on, lang) }), undo: { type:
        "payprop-table-undo" as const, id: e.id } })),
    ...state.ppPools.map((e) => ({ id: e.id, undone: e.undone, by: e.by,
      on: e.on, line: say("log.pool", { name: who(e.by),
        date: formatDate(e.on, lang) }), undo: { type:
        "payprop-pool-undo" as const, id: e.id } })),
  ].sort((a, b) => b.id - a.id);
  const b = board(data, state, cycleId);
  return (
    <div className={t.page}>
      <PageHead title={say("tableTitle")} lede={say("tableLede")} />
      <Card container pad="md" className={s.block}>
        {table.map((r) => (
          <div key={r.rating} className={s.grid}>
            <strong className={s.strong}>{say("rating")} {r.rating}</strong>
            {(["minBp", "defaultBp", "maxBp"] as const).map((k) => (
              <label key={k} className={s.field}>
                {say(k === "minBp" ? "min" : k === "maxBp" ? "max"
                  : "start")}
                <input className={s.input} inputMode="decimal"
                  aria-label={`${say("rating")} ${r.rating}: ${say(
                    k === "minBp" ? "min" : k === "maxBp" ? "max"
                      : "start")}`}
                  value={cell(r, k)} readOnly={!live}
                  onChange={(e) => setCells({ ...cells,
                    [`${r.rating}${k}`]: e.target.value })} />
              </label>))}
          </div>))}
        {bad && <p className={s.flag} role="alert">{say("tableBad")}</p>}
        {live && <div className={s.bits}>
          <Button variant="primary" onClick={saveTable}>
            {say("saveTable")}</Button></div>}
      </Card>
      <Card as="section" labelledBy="pp-pool" pad="md" container
        className={s.block}>
        <SectionHeader level={2} id="pp-pool" title={say("poolTitle")} />
        <p className={s.note}>{mask(say("poolLede"))}</p>
        <CyclePick choices={choices} value={cycleId} onChange={setCycle} />
        <div className={s.bits}>
          <Money value={fils(b.pool)} size="md" />
          {poolOf(state, cycleId) === null && <span className={s.note}>
            {say("poolSeed")}</span>}
        </div>
        {gm && live ? (
          <div className={s.bits}>
            <label className={s.field}>{say("poolLabel")}
              <input className={s.input} inputMode="decimal" value={amount}
                onChange={(e) => setAmount(e.target.value)} />
            </label>
            <Button variant="primary" onClick={savePool}>
              {say("poolSave")}</Button>
          </div>
        ) : <p className={s.note}>{say("gmOnly")}</p>}
        {poolBad && <p className={s.flag} role="alert">{say("poolBad")}</p>}
      </Card>
      <Card as="section" labelledBy="pp-log" pad="md" container
        className={s.block}>
        <SectionHeader level={2} id="pp-log" title={say("log")} />
        <ul className={s.list}>
          {log.map((e) => (
            <li key={`${e.undo.type}-${e.id}`} className={s.row}>
              <span>{e.line}{e.undone ? ` (${say("undone")})` : ""}</span>
              {!e.undone && live && (e.undo.type === "payprop-table-undo"
                || gm) && (
                <Button variant="quiet" onClick={() => dispatch(e.undo)}>
                  {say("undo")}</Button>)}
            </li>))}
        </ul>
      </Card>
    </div>
  );
}
