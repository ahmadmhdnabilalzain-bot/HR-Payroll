import {
  statementsPeriodOf,
  statementsPeriods,
  type StatementsJournal,
} from "@payroll/engine";
import { useMemo, useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { factsOf } from "../../ledger/accounts";
import { useAcct } from "../../ledger/bits";
import { useBooks, type BooksApi } from "../api";
import type { BooksDraftEvent } from "../types";
import { journalsIn } from "./data";
import type { Ctx } from "./explain";
import type { StatementsOutput, StatementsStatement } from "./events";
import { whyNotStatements } from "./rules";
import { useSay } from "./words";

export interface StatementsData {
  books: BooksApi;
  journals: StatementsJournal[];
  periods: string[];
  period: string;
  setPeriod(p: string): void;
  comparative: boolean;
  setComparative(on: boolean): void;
  ctx: Ctx;
  /** Writes the audit entry for a statement taken (never throws). */
  record(statement: StatementsStatement, output: StatementsOutput,
    subject: string | null): void;
}

/**
 * What every statement page reads: the ledger's journals in the
 * engine's shape, the months to pick from, the month and the
 * comparative switch the person chose, and the audit writer.
 */
export function useStatementsData(): StatementsData {
  const books = useBooks();
  const { api } = books;
  const say = useSay();
  const acct = useAcct();
  const { lang } = useLocale();
  const journals = useMemo(() => journalsIn(api.ledger.journals),
    [api.ledger.journals]);
  const facts = useMemo(() => factsOf(api.mode), [api.mode]);
  const periods = useMemo(() => statementsPeriods(journals, api.today),
    [journals, api.today]);
  const [pick, setPick] = useState<string | null>(null);
  const [comparative, setComparative] = useState(false);
  const now = statementsPeriodOf(api.today);
  const period = pick !== null && periods.includes(pick) ? pick
    : periods.includes(now) ? now : periods[periods.length - 1] ?? now;
  const ctx: Ctx = { say, lang, acct, period, journals, facts };
  const record: StatementsData["record"] = (statement, output, subject) => {
    const step = { kind: "statements-run" as const, period, statement,
      output, comparative, subject };
    const draft = { ...step, by: api.me, on: api.today } as
      BooksDraftEvent;
    if (whyNotStatements(books.log, draft) === null) books.add(step);
  };
  return { books, journals, periods, period, setPeriod: setPick,
    comparative, setComparative, ctx, record };
}
