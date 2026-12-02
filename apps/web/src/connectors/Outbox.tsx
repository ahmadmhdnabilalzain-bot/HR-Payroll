import { fils } from "@payroll/engine";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { Card, SectionHeader } from "../ui/kit";
import { infoOf, outboxOf } from "./model";
import { useConn } from "./useConn";
import { useSay, type WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import s from "./connectors.module.css";

/**
 * The demo outbox: each journal file sent from a connector page, newest
 * first. It is a list of the run log's sends and nothing more; no real
 * system receives a file from here.
 */
export function Outbox() {
  const api = useConn();
  const say = useSay();
  const { lang } = useLocale();
  const sends = outboxOf(api.conn);
  return (
    <Card as="section" ariaLabel={say("o.title")} informational>
      <SectionHeader title={say("o.title")} />
      <p className={s.note} role="note">{say("o.lede")}</p>
      {sends.length === 0 ? <p className={s.note}>{say("o.none")}</p> : (
        <div className={s.scroll} role="region" tabIndex={0}
          aria-label={say("o.title")}>
          <table className={l.table}>
            <thead><tr>
              {(["package", "period", "count", "total", "time", "who"] as
                const).map((k) => (
                <th key={k} scope="col">{say(`o.col.${k}` as WordKey)}</th>))}
            </tr></thead>
            <tbody>
              {sends.map((r) => (
                <tr key={r.seq}>
                  <td>{infoOf(r.connector)?.name ?? r.connector}{" "}
                    <span className={s.demoTag}>{say("c.demoConnector")}
                    </span></td>
                  <td>{r.from === undefined || r.to === undefined ? ""
                    : say("o.period", { from: formatDate(r.from, lang),
                      to: formatDate(r.to, lang) })}</td>
                  <td>{r.records}</td>
                  <td><Money tween={false} value={fils(BigInt(r.debit))} />
                  </td>
                  <td>{formatDate(r.on, lang)}</td>
                  <td>{api.d.employee(r.by).name[lang]}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
    </Card>
  );
}
