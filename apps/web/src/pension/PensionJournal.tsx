import { fils } from "@payroll/engine";
import { useBooks } from "../books/api";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { accountOf } from "../ledger/accounts";
import { useSay as useLedgerSay, whyWord } from "../ledger/words";
import s from "../intel/workforce/intel.module.css";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import {
  journalStatusOf,
  mayPrepareJournal,
  periodOf,
  planPensionJournal,
  whyNotPensionJournal,
  type PensionJournalWhy,
} from "./journal";
import { journalsOf } from "./state";
import { usePension, usePensionSteps } from "./use";
import { useWords, type Say, type WordKey } from "./words";

/**
 * "Prepare pension journal" on the pension report, shown only while
 * Compute pension is on. It prepares one manual journal a month through
 * the ledger's own prepare path (j-prepare): a second person signs it
 * off in Journals. Only HR may prepare, as for any manual journal.
 */

/** Why the journal may not be prepared now, in words (null: it may). */
function reasonOf(why: PensionJournalWhy | null, period: string,
  say: Say, lsay: ReturnType<typeof useLedgerSay>): string | null {
  if (why === null) return null;
  switch (why) {
    case "pension-off": return say("jr.off");
    case "pension-nothing": return say("jr.nothing");
    case "pension-already": return say("jr.already", { period });
    default: return say("jr.refused", { why: lsay(whyWord(why)) });
  }
}

export function PensionJournal() {
  const { state } = useDemo();
  const view = usePension();
  const books = useBooks();
  const steps = usePensionSteps();
  const say = useWords();
  const lsay = useLedgerSay();
  const toast = useToast();
  const { lang } = useLocale();
  if (!view.settings.computePension) return null;
  const { api } = books;
  const ledger = api.s.ledgerLog;
  const plan = planPensionJournal(view);
  const period = periodOf(view.year, view.month);
  const why = whyNotPensionJournal(view, journalsOf(state), ledger);
  const status = journalStatusOf(ledger, period);
  const mayPrepare = mayPrepareJournal(api.s.role, api.canAct,
    api.s.readOnly);
  const prepare = (): void => {
    if (plan === null || why !== null || !mayPrepare) return;
    api.log({ kind: "j-prepare", ...plan.draft });
    steps.recordJournal(plan.period);
    toast.show(say("jr.done", { period: plan.period }));
  };
  const reason = reasonOf(why, period, say, lsay);
  return (
    <section aria-labelledby="pj-h" data-pension-journal="">
      <Card container pad="md">
      <SectionHeader level={3} id="pj-h" title={say("jr.title")} />
      <p className={s.muted}>{say("jr.lede")}</p>
      {plan !== null && (
        <div className={s.tableWrap}><table className={s.table}>
          <caption className="visually-hidden">{say("jr.title")}</caption>
          <thead><tr>
            <th scope="col">{say("jr.col.account")}</th>
            <th scope="col" className={s.num}>{say("jr.col.debit")}</th>
            <th scope="col" className={s.num}>{say("jr.col.credit")}</th>
          </tr></thead>
          <tbody>
            {plan.draft.lines.map((l, i) => {
              const a = accountOf(l.account);
              const name = a === undefined ? l.account
                : `${l.account} ${lang === "ar" ? a.nameAr : a.name}`;
              return (
                <tr key={`${l.account}-${i}`}>
                  <th scope="row">{name}</th>
                  <td className={s.num}>{l.debit === 0n ? "" :
                    <Money value={fils(l.debit)} size="sm" tween={false} />}
                  </td>
                  <td className={s.num}>{l.credit === 0n ? "" :
                    <Money value={fils(l.credit)} size="sm" tween={false} />}
                  </td>
                </tr>);
            })}
          </tbody>
        </table></div>)}
      {status !== null && (
        <p role="status" data-journal-status={status}>
          <StatusChip tone={status === "waiting" ? "attention"
            : status === "signed" ? "positive" : "critical"}>
            {say(status === "waiting" ? "jr.waiting"
              : status === "signed" ? "jr.signed" : "jr.declined")}
          </StatusChip>
        </p>)}
      {mayPrepare ? (
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={why !== null} onClick={prepare}>
          {say("jr.button")}</button>
      ) : <p className={s.muted}>{say("jr.onlyHr")}</p>}
      {reason !== null && <p className={s.muted} data-why={why}>
        {reason}</p>}
      </Card>
    </section>
  );
}
