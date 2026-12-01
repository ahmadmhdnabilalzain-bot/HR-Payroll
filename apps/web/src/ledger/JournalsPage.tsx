import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { Status } from "../ui/Status";
import { buttonClass } from "../ui/Button";
import { ReportPage, type Cell } from "../ui/templates";
import { DraftActions } from "./Decide";
import { sourceWord, stateWord } from "./bits";
import { beforeJournals } from "./claims-ledger";
import { OPENING_PARTS, type Journal, type OpeningPart } from "./derive";
import { useLedger, type LedgerApi } from "./sources";
import { waitingJournals } from "./state";
import { useSay, type Say, type WordKey } from "./words";
import s from "../ui/panel.module.css";

const NEXT: readonly { key: WordKey; event: string }[] = [
  { key: "ev.pay-run", event: "pay-run" },
  { key: "ev.salary-file", event: "salary-file" },
  { key: "ev.stmt-match", event: "stmt-match" },
  { key: "ev.final-settlement", event: "final-settlement" },
  { key: "ev.expense-claim", event: "expense-claim" },
  { key: "ev.expense-paid", event: "expense-paid" }];

/** What waits for sign-off, and where each posting event stands. */
function Panels(p: { api: LedgerApi; say: Say }) {
  const { lang } = useLocale();
  const { api, say } = p;
  const waiting = waitingJournals(api.s.ledgerLog);
  const stand = (event: string): { text: string; done: boolean } => {
    const x = api.ledger.standing.find((r) => r.event === event);
    return x === undefined ? { text: "", done: false }
      : x.waiting === null ? { done: true, text: say("next.posted",
        { n: formatNumber(x.posted, lang) }) }
        : { done: false, text: say(`wait.${x.waiting}` as WordKey) };
  };
  return (
    <>
      {waiting.length > 0 && (
        <section className={s.card} aria-label={say("draft.title")}>
          <h2 className={s.h2}>{say("draft.title")}</h2>
          <ul className={s.list}>
            {waiting.map((j) => (
              <li key={j.seq} className={s.item}>
                <span className={s.itemMain}>
                  <a className={s.link}
                    href={hrefOf("ledger", "journals", `man:${j.seq}`)}>
                    {j.memo}</a>
                  <span className={s.note}>{say("draft.by", {
                    name: api.d.employee(j.by).name.en,
                    date: formatDate(j.on, lang) })}</span>
                </span>
                <DraftActions seq={j.seq} ledger={api} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className={s.card} aria-label={say("next.title")}>
        <h2 className={s.h2}>{say("next.title")}</h2>
        <p className={s.note}>{say("next.sub")}</p>
        <ul className={s.list}>
          {NEXT.map((n) => (
            <li key={n.event} className={s.item}>
              <a className={s.link} href={hrefOf("ledger", "matrix")}>
                {say(n.key)}</a>
              <Status tone={stand(n.event).done ? "done" : "check"}>
                {stand(n.event).text}</Status>
            </li>
          ))}
        </ul>
      </section>
      <Opening api={api} say={say} />
      <Before api={api} say={say} />
      {api.ledger.exceptions.length > 0 && (
        <section className={s.card} aria-label={say("exceptions.title")}>
          <h2 className={s.h2}>{say("exceptions.title")}</h2>
          <ul className={s.list}>
            {api.ledger.exceptions.map((x) => (
              <li key={x.id} className={s.item}>
                {say("exceptions.row", { id: x.id })}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** Where each part of the demo opening ties: its own list. */
const OPENING_HREF: Record<OpeningPart, string> = {
  sales: hrefOf("sales", "aging"), supplier: hrefOf("payables", "bills"),
  purchase: hrefOf("purchase", "commitments"),
  stock: hrefOf("stock", "valuation"), assets: hrefOf("assets", "register"),
};

/** The demo opening journals, said plainly: what they are, per part. */
function Opening(p: { api: LedgerApi; say: Say }) {
  const { lang } = useLocale();
  const { api, say } = p;
  const mine = api.ledger.journals.filter((j) => j.source === "opening");
  if (mine.length === 0) return null;
  const partOf = (id: string): string => id.split(":")[1] ?? "";
  return (
    <section className={s.card} aria-label={say("opening.title")}>
      <h2 className={s.h2}>{say("opening.title")}</h2>
      <p className={s.note}>{say("opening.lede")}</p>
      <ul className={s.list}>
        {OPENING_PARTS.map((part) => {
          const n = mine.filter((j) => partOf(j.id) === part).length;
          return n === 0 ? null : (
            <li key={part} className={s.item}>
              <a className={s.link} href={OPENING_HREF[part]}>
                {say(`opening.${part}`)}</a>
              <span className={s.note}>{say("opening.row",
                { n: formatNumber(n, lang) })}</span>
            </li>);
        })}
      </ul>
    </section>
  );
}

/** Journals from before the demo's ledger: listed, never totalled. */
function Before(p: { api: LedgerApi; say: Say }) {
  const { lang } = useLocale();
  const { api, say } = p;
  const rows = beforeJournals(api.d, api.mode);
  if (rows.length === 0) return null;
  return (
    <section className={s.card} aria-label={say("before.title")}>
      <h2 className={s.h2}>{say("before.title")}</h2>
      <p className={s.note}>{say("before.lede")}</p>
      <ul className={s.list}>
        {rows.map((j) => (
          <li key={j.id} className={s.item}>
            <span className={s.itemMain}>
              <a className={s.link} href={hrefOf("ledger", "journals",
                j.id)}>{j.number}</a>
              <span className={s.note}>{say(sourceWord(j.source))}
                {", "}{j.detail}{", "}{formatDate(j.postingDate, lang)}
              </span>
            </span>
            <Money value={fils(j.total)} size="sm" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The journals: posted, newest first, with what waits above them. */
export function JournalsPage() {
  const api = useLedger();
  const say = useSay();
  const { lang } = useLocale();
  const { ledger } = api;
  const rows = [...ledger.journals].sort((a, c) =>
    c.postingDate.localeCompare(a.postingDate) ||
    c.number.localeCompare(a.number));
  const numberOf = (id: string): string => ledger.byId.get(id)?.number ??
    id;
  const cells: Cell[][] = rows.map((j: Journal) => [j.number,
    formatDate(j.postingDate, lang), say(sourceWord(j.source)),
    j.detail === "" ? "–" : j.detail, { fils: fils(j.total) },
    stateWord(j, say, numberOf)]);
  const mayNew = api.s.role === "hr" && api.canAct;
  return (
    <ReportPage title={say("journals.title")}
      period={say("journals.period")}
      figure={{ label: say("journals.figure"),
        value: <span className="tabular">{formatNumber(rows.length,
          lang)}</span> }}
      chart={<Panels api={api} say={say} />}
      columns={[{ label: say("col.number") }, { label: say("col.date") },
        { label: say("col.source") }, { label: say("col.memo") },
        { label: say("col.amount"), end: true, money: true },
        { label: say("col.state") }]}
      rows={cells} csvName="journals-2026-10.csv"
      empty={{ title: say("journals.none") }}
      state={waitingJournals(api.s.ledgerLog).length > 0
        ? { word: say("state.waiting",
          { n: waitingJournals(api.s.ledgerLog).length }), tone: "warning" }
        : { word: say("state.upToDate"), tone: "success" }}
      rowHref={(r) => {
        const j = rows[r];
        return j === undefined ? undefined
          : hrefOf("ledger", "journals", j.id);
      }}
      actions={mayNew ? (
        <a className={buttonClass("secondary")}
          href={hrefOf("ledger", "journals", "new")}>
          {say("journals.new")}</a>) : undefined} />
  );
}
