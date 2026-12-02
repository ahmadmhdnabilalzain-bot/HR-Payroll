import { hrefOf } from "../demo/route";
import { formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, StatusChip } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { Page, useAcct } from "./bits";
import { matrixOf, type MatrixRow } from "./matrix";
import { useLedger } from "./sources";
import { useSay, type Say, type WordKey } from "./words";
import s from "./ledger.module.css";
import m from "./matrix-pages.module.css";

/** The word for where a row's event stands now. */
function Standing(p: { row: MatrixRow; say: Say; standing:
  readonly { event: string; posted: number; waiting: string | null }[] }) {
  const { lang } = useLocale();
  const { row, say } = p;
  if (!row.live) {
    return <StatusChip tone="neutral">{say("wait.no-map")}</StatusChip>;
  }
  const x = p.standing.find((r) => r.event === row.event);
  if (x === undefined) return null;
  return x.waiting === null
    ? <StatusChip tone="positive">{say("next.posted",
      { n: formatNumber(x.posted, lang) })}</StatusChip>
    : <StatusChip tone="attention">{say(`wait.${x.waiting}` as
      WordKey)}</StatusChip>;
}

/**
 * The posting matrix: the rule table the demo makes its journals from.
 * Read as the engine reads it (the pay-run and settlement rows are the
 * engine's own built-in rules), with where each event stands today.
 */
export function MatrixPage() {
  const api = useLedger();
  const say = useSay();
  const acct = useAcct();
  const rows = matrixOf(api.mode);
  return (
    <Page>
      <PageHead title={say("m.title")} lede={say("m.lede")}
        state={{ word: say("m.state", { n: rows.length }) }}
        crumbs={[{ label: say("journals.title"),
          href: hrefOf("ledger", "journals") }]} />
      <Card as="section" pad="md" className={m.body} informational
        ariaLabel={say("m.title")}>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">{say("m.event")}</th>
                <th scope="col">{say("m.posts")}</th>
                <th scope="col">{say("m.series")}</th>
                <th scope="col">{say("m.rule")}</th>
                <th scope="col">{say("m.standing")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.event}>
                  <th scope="row">
                    <span className={s.link}>{say(`ev.${r.event}` as
                      WordKey)}</span>
                    <span className={s.note}>{say(`signer.${r.signer}` as
                      WordKey)}</span>
                  </th>
                  <td>
                    <ul className={s.stack}>
                      {r.lines.map((l, i) => (
                        <li key={i}>
                          <strong>{say(`side.${l.side}` as WordKey)}</strong>
                          {" "}{l.account === "coded" ? say("m.coded")
                            : acct(l.account)}
                          <span className={s.note}> {say(l.holds as
                            WordKey)}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td><span className={s.mono}>{r.series}</span></td>
                  <td><span className={s.mono}>{r.ruleId} v{r.ruleVersion}
                  </span></td>
                  <td><Standing row={r} say={say}
                    standing={api.ledger.standing} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={s.note}>{say(api.mode === "S" ? "m.mode"
          : "m.modeB")}</p>
        <p className={s.note}>{say("m.claimNote")}</p>
        <p className={s.note}>{say("m.manual")}</p>
      </Card>
      <PageFoot />
    </Page>
  );
}
