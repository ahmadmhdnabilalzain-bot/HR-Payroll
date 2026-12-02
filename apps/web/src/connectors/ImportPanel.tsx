import { targetOf, type PartyKind } from "@payroll/engine";
import { useState } from "react";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Banner } from "./Banner";
import type { ConnectorInfo, LoggedProblem } from "./model";
import { checkParties, sampleFile } from "./run";
import { useConn } from "./useConn";
import { useSay, type WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import s from "./connectors.module.css";

const KINDS: readonly PartyKind[] = ["supplier", "customer"];

/** A list of row-level problems, in words. */
export function Problems(p: { list: readonly LoggedProblem[] }) {
  const say = useSay();
  return (
    <div className={s.scroll} role="region" tabIndex={0}
      aria-label={say("e.title")}>
      <table className={l.table}>
        <thead><tr>
          {(["row", "column", "problem", "value"] as const).map((k) => (
            <th key={k} scope="col">{say(`e.col.${k}` as WordKey)}</th>))}
        </tr></thead>
        <tbody>
          {p.list.map((x, i) => (
            <tr key={i}>
              <td>{x.row === 0 ? say("e.wholeFile") : x.row}</td>
              <td>{x.column}</td>
              <td>{say(`p.${x.code}` as WordKey)}</td>
              <td className={s.mono}>{x.text}</td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The supplier and customer file check of one connector: paste a file in
 * the connector's column layout, or load a fictional sample, and read it
 * row by row. Problems are listed by row; nothing is imported anywhere.
 */
export function ImportPanel(p: { info: ConnectorInfo }) {
  const { info } = p;
  const api = useConn();
  const say = useSay();
  const [kind, setKind] = useState<PartyKind>("supplier");
  const [text, setText] = useState("");
  const [out, setOut] = useState<{ rows: number;
    problems: LoggedProblem[] } | null>(null);
  const cols = targetOf(info.id)[kind].header.join(", ");
  const check = (): void => {
    const r = checkParties(info.id, kind, text);
    setOut({ rows: r.rows, problems: r.step.problems });
    api.add(r.step);
  };
  return (
    <Card as="section" ariaLabel={say("d.import")}>
      <SectionHeader title={say("d.import")} />
      <p className={s.note}>{say("d.importLede", { name: info.name })}</p>
      <fieldset className={s.fieldset}>
        <legend className={s.legend}>{say("d.import")}</legend>
        {KINDS.map((k) => (
          <label key={k} className={s.choice}>
            <input type="radio" name={`cn-kind-${info.id}`}
              checked={kind === k} onChange={() => {
                setKind(k);
                setText("");
                setOut(null);
              }} />
            <span>{say(`d.kind.${k}` as WordKey)}</span>
          </label>))}
      </fieldset>
      <p className={s.note}>{say("d.columns", { cols })}</p>
      <div className={l.field}>
        <label htmlFor={`cn-paste-${info.id}`}>{say("d.paste")}</label>
        <textarea id={`cn-paste-${info.id}`} className={`${l.input} ${
          s.paste}`} value={text} spellCheck={false}
          onChange={(e) => setText(e.target.value)} />
      </div>
      <p className={s.note}>{say("d.sampleNote")}</p>
      <div className={s.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            setText(sampleFile(info.id, kind, false));
            setOut(null);
          }}>{say("d.useSample")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            setText(sampleFile(info.id, kind, true));
            setOut(null);
          }}>{say("d.useFaulty")}</button>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!api.mayAct} onClick={check}>{say("d.check")}</button>
      </div>
      {out !== null && (out.problems.length === 0
        ? <Banner tone="positive" role="status">{say("d.checkOk",
          { n: out.rows })}</Banner>
        : (
          <div role="status">
            <Banner tone="attention">{say("d.checkBad",
              { n: out.problems.length })}</Banner>
            <Problems list={out.problems} />
          </div>))}
    </Card>
  );
}
