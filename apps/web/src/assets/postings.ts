import type { DemoState } from "../demo/state";
import { cashAccount, type Mode } from "../ledger/accounts";
import type { BooksPosting } from "../ledger/derive";
import { ACCRUED, catOf, GAIN, LOSS, type Asset, type AssetsState }
  from "./model";
import { runJournal, type JLineIn } from "./run";
import { world } from "./world";

const RULE = "assets-v1";

const post = (id: string, date: string, by: string, detail: string,
  lines: JLineIn[]): BooksPosting => ({ id, date, by, detail, lines,
  source: "assets", ruleId: RULE });

/** Acquisition: Dr the category's cost, Cr 2020 Accrued expenses (the
 * supplier bill is matched by a person). */
export function acquisitionLines(a: Asset): JLineIn[] {
  const n = BigInt(a.cost);
  return [{ account: catOf(a.category).cost, debit: n, credit: 0n },
    { account: ACCRUED, debit: 0n, credit: n }];
}

/** Disposal: Dr cash for the proceeds, Dr accumulated depreciation to
 * date, Cr cost; the difference to 4910 (Cr) or 6140 (Dr). */
export function disposalLines(a: Asset, mode: Mode): JLineIn[] {
  const d = a.disposal;
  if (d === null) return [];
  const c = catOf(a.category);
  const out: JLineIn[] = [];
  const dr = (account: string, n: number): void => {
    if (n > 0) out.push({ account, debit: BigInt(n), credit: 0n });
  };
  dr(cashAccount(mode), d.proceeds);
  dr(c.acc, d.accumulated);
  if (d.result < 0) dr(LOSS, -d.result);
  out.push({ account: c.cost, debit: 0n, credit: BigInt(a.cost) });
  if (d.result > 0) out.push({ account: GAIN, debit: 0n,
    credit: BigInt(d.result) });
  return out;
}

/** The journals of the register, derived from its state (so taking a
 * step back removes the journal). Brought-forward assets post no
 * acquisition: they are from before the ledger's window. */
export function postingsOf(p: AssetsState, mode: Mode): BooksPosting[] {
  const w = world(p);
  const out: BooksPosting[] = [];
  for (const a of w.assets) {
    if (!a.seeded) out.push(post(`auto:assets:acq:${a.id}`, a.acquired,
      a.by, `${a.tag} ${a.description}`, acquisitionLines(a)));
    if (a.disposal !== null) out.push(post(`auto:assets:disp:${a.id}`,
      a.disposal.date, a.disposal.by, `${a.tag} ${a.disposal.method}`,
      disposalLines(a, mode)));
  }
  for (const r of w.runs) {
    if (r.state !== "posted") continue;
    out.push(post(`auto:assets:run:${r.month}`, r.date,
      r.decidedBy ?? r.by, `Depreciation ${r.month}`,
      runJournal(r.lines)));
  }
  return out;
}

/** The journals this module asks for (ledger/books.ts). Nothing posts
 * until a person acts: the seeded register posts nothing. */
export function assetPostings(s: DemoState, mode: Mode): BooksPosting[] {
  return postingsOf(s.assets, mode);
}
