import {
  EXPENSE_MAP_DEFS,
  resolveExpenseMap,
  type ExpenseMapEntry,
} from "@payroll/engine";
import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { Status } from "../ui/Status";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { Page, useAcct } from "./bits";
import { categoryName, claimCategories } from "./claims";
import { ClaimsToLedger } from "./ClaimsToLedger";
import { MapChangeForm } from "./MapChangeForm";
import { useMapEnv, type MapEnv } from "./mapEnv";
import { FALLBACK } from "./mapForm";
import { currentOverrides, waitingMapAsks } from "./mapLog";
import { MapWaiting } from "./MapWaiting";
import { useSay, type Say, type WordKey } from "./words";
import s from "./ledger.module.css";
import m from "./matrix-pages.module.css";

/** The words of one entry's VAT code: ours, or the table's. */
const vatWord = (say: Say, e: ExpenseMapEntry): string =>
  e.vat === "none" ? say("em.vat.none")
    : say(`em.vat.${e.vat}` as WordKey);

interface RowProps {
  code: string;
  name: string;
  entry: ExpenseMapEntry;
  waiting: boolean;
  env: MapEnv;
  onChange: (code: string) => void;
}

/** One category: where it posts, and whether the company changed it. */
function Row(p: RowProps) {
  const say = useSay();
  const acct = useAcct();
  const { entry: e } = p;
  const changed = e.origin === "override";
  return (
    <tr>
      <th scope="row">
        <span className={s.link}>{p.name}</span>
        {e.d17case !== null && (
          <span className={s.note}>{say("em.d17", { case: e.d17case })}
          </span>)}
      </th>
      <td>{acct(e.account)}</td>
      <td>{vatWord(say, e)}</td>
      <td>{say(e.receipt ? "em.receipt.yes" : "em.receipt.no")}</td>
      <td>{say(`em.route.${e.route}` as WordKey)}</td>
      <td>{say(changed ? "em.source.company" : "em.source.design")}</td>
      <td>
        <Status tone={p.waiting ? "check" : changed ? "done" : "neutral"}>
          {say(p.waiting ? "em.state.waiting" : changed
            ? "em.state.changed" : "em.state.default")}</Status>
      </td>
      <td>
        {p.env.canAct && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-label={`${say("em.change")}: ${p.name}`}
            disabled={p.waiting} onClick={() => p.onChange(p.code)}>
            {say("em.change")}</button>)}
      </td>
    </tr>
  );
}

/**
 * Setup, Expense accounts: the map from a claim's category to its
 * ledger account, one row per category, read by everyone who may see the
 * ledger and changed by HR or the General manager with a reason and a
 * second person's sign-off. The starting rows are our design (the
 * research note, section 5), every VAT code starts on Not decided, and
 * the screen says to confirm each with the accountant.
 */
export function ExpenseMapPage() {
  const env = useMapEnv();
  const say = useSay();
  const acct = useAcct();
  const { lang } = useLocale();
  const [open, setOpen] = useState<string | null>(null);
  const log = env.s.ledgerLog;
  const over = currentOverrides(log);
  const asks = waitingMapAsks(log);
  const touched = (code: string): boolean => asks.some((a) =>
    a.changes.some((c) => c.key.startsWith(`map.${code}.`) ||
      (code === FALLBACK && c.key === "map.fallback.account")));
  const own = claimCategories(env.d, env.s).filter((c) =>
    !EXPENSE_MAP_DEFS.some((x) => x.code === c.code));
  const labels = new Map(own.map((c) => [c.code, c.label]));
  const labelOf = (code: string): string => categoryName(code, lang) ??
    labels.get(code) ?? code;
  const entry = (code: string): ExpenseMapEntry =>
    resolveExpenseMap(code, env.today, over);
  const fb = entry("?");
  return (
    <Page>
      <PageHead title={say("em.title")} lede={say("em.lede")}
        state={asks.length > 0
          ? { word: say("state.waiting", { n: asks.length }),
            tone: "warning" }
          : { word: say("state.upToDate"), tone: "success" }} />
      <Card as="section" pad="md" className={m.body}
        ariaLabel={say("em.title")}>
        <p className={s.note}>{say("em.vatNote")}</p>
        <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">{say("em.col.category")}</th>
              <th scope="col">{say("em.col.account")}</th>
              <th scope="col">{say("em.col.vat")}</th>
              <th scope="col">{say("em.col.receipt")}</th>
              <th scope="col">{say("em.col.route")}</th>
              <th scope="col">{say("em.col.source")}</th>
              <th scope="col">{say("em.col.state")}</th>
              <th scope="col">{say("em.col.act")}</th>
            </tr>
          </thead>
          <tbody>
            {EXPENSE_MAP_DEFS.map((d) => (
              <Row key={d.code} code={d.code} name={labelOf(d.code)}
                entry={entry(d.code)} env={env} waiting={touched(d.code)}
                onChange={setOpen} />
            ))}
          </tbody>
        </table>
        </div>
        {!env.canAct && <p className={s.note}>{say("em.readOnly")}</p>}
      </Card>
      <ClaimsToLedger env={env} />
      <Card as="section" pad="md" className={m.body}
        ariaLabel={say("em.fallback.title")}>
        <SectionHeader title={say("em.fallback.title")} />
        <p className={s.note}>{say("em.fallback.text")}</p>
        <ul className={s.list}>
          <li className={s.item}>
            <span className={s.itemMain}>{acct(fb.account)}</span>
            {env.canAct && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={touched(FALLBACK)}
                onClick={() => setOpen(FALLBACK)}>
                {say("em.change")}</button>)}
          </li>
        </ul>
      </Card>
      <div data-static="">
      <Card as="section" pad="md" className={m.body}
        ariaLabel={say("em.unmapped.title")}>
        <SectionHeader title={say("em.unmapped.title")} />
        {own.length === 0 ? (
          <p className={s.note}>{say("em.unmapped.none")}</p>
        ) : (
          <ul className={s.list}>
            {own.map((c) => {
              const e = entry(c.code);
              return (
                <li key={c.code} className={s.item}>
                  <span className={s.itemMain}>
                    <span>{c.label}</span>
                    <span className={s.note}>{acct(e.account)}{" "}
                      {e.origin === "fallback" ? say("em.state.default")
                        : say("em.unmapped.note")}</span>
                  </span>
                  {env.canAct && (
                    <button type="button" className={`${b.btn} ${b.secondary}`}
                      aria-label={`${say("em.unmapped.choose")}: ${c.label}`}
                      disabled={touched(c.code)}
                      onClick={() => setOpen(c.code)}>
                      {say("em.unmapped.choose")}</button>)}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      </div>
      {open !== null && env.canAct && (
        <MapChangeForm key={open} code={open} env={env}
          name={open === FALLBACK ? say("em.fallback.title")
            : labelOf(open)} onClose={() => setOpen(null)} />)}
      <MapWaiting env={env} labelOf={labelOf} />
      <PageFoot />
    </Page>
  );
}
