import { fils } from "@payroll/engine";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { Problems } from "./ImportPanel";
import { errorLog, runsOf, type ConnectorInfo } from "./model";
import { useConn } from "./useConn";
import { useSay, type WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import s from "./connectors.module.css";

/** The run log and the error log of one connector, newest first. */
export function Logs(p: { info: ConnectorInfo }) {
  const { info } = p;
  const api = useConn();
  const say = useSay();
  const { lang } = useLocale();
  const runs = runsOf(api.conn, info.id).reverse();
  const errors = errorLog(api.conn, info.id);
  return (
    <>
      <section className={l.card} aria-label={say("l.title")}>
        <h2 className={l.h2}>{say("l.title")}</h2>
        <p className={l.note}>{say("l.lede")}</p>
        {runs.length === 0 ? <p className={l.note}>{say("l.none")}</p> : (
          <div className={s.scroll} role="region" tabIndex={0}
            aria-label={say("l.title")}>
            <table className={l.table}>
              <thead><tr>
                {(["when", "by", "what", "file", "records", "debits",
                  "credits", "hash", "result"] as const).map((k) => (
                  <th key={k} scope="col">{say(`l.col.${k}` as WordKey)}
                  </th>))}
              </tr></thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.seq}>
                    <td>{formatDate(r.on, lang)}</td>
                    <td>{api.d.employee(r.by).name[lang]}</td>
                    <td>{say(`l.what.${r.what}` as WordKey)}{r.sample
                      ? ` (${say("l.sample")})` : ""}</td>
                    <td>{r.file}</td>
                    <td>{r.records}</td>
                    <td>{r.what === "journal" ? <Money tween={false}
                      value={fils(BigInt(r.debit))} /> : ""}</td>
                    <td>{r.what === "journal" ? <Money tween={false}
                      value={fils(BigInt(r.credit))} /> : ""}</td>
                    <td className={s.hash}>{r.hash}</td>
                    <td>{r.ok ? say("l.pass")
                      : say("l.fail", { n: r.problems.length })}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>)}
      </section>
      <section className={l.card} aria-label={say("e.title")}>
        <h2 className={l.h2}>{say("e.title")}</h2>
        {errors.length === 0 ? <p className={l.note}>{say("e.none")}</p>
          : <Problems list={errors.map((e) => e.problem)} />}
      </section>
    </>
  );
}
