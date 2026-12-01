import { fils } from "@payroll/engine";
import { isBlocking, openIssues } from "../demo/derive";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useRunDetail } from "../demo/useRunDetail";
import { formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Avatar } from "../ui/Avatar";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { LinkItem } from "../ui/RowLink";
import { ChangeNote, monthName, SignedMoney } from "./Change";
import s from "./Sign.module.css";

/** Changes the table shows before "See all changes". */
const ROWS = 6;

/**
 * "What you are signing off": the figure that goes to the file, the
 * net pay it comes from, what is held back and why, then the total.
 * Every amount is from the run's own totals (never typed here).
 */
export function SignFigures() {
  const { t } = useLocale();
  const { data } = useDemo();
  const d = useRunDetail();
  const h = data.headline();
  const held = h.headcount - h.sifPeople;
  return (
    <Card variant="flat" as="section" labelledBy="sign-what"
      className={s.blockCard}>
      <SectionHeader id="sign-what" title={t("payrun.signWhat")} />
      <p className={s.eyebrow}>
        {t("payrun.signGoes", { count: h.sifPeople })}
      </p>
      <p className={s.figure}><Money value={h.sifTotalFils} size="hero" /></p>
      <dl className={s.lines}>
        <div className={s.line}>
          <dt>{t("payrun.signNet", { count: h.headcount })}</dt>
          <dd className={s.note}>
            <ChangeNote now={d.totals.net} prev={d.prev.net}
              month={d.prevMonth} />
          </dd>
          <dd className={s.amount}><Money value={h.netTotalFils} /></dd>
        </div>
        <div className={s.line}>
          <dt>{t("payrun.signHeld")}</dt>
          <dd className={s.note}>
            {t("payrun.signHeldNote", { count: held })}
          </dd>
          <dd className={s.amount}>
            <Money value={fils(-h.heldNetFils)} signed />
          </dd>
        </div>
        <div className={`${s.line} ${s.total}`}>
          <dt>{t("payrun.signTotal")}</dt>
          <dd className={s.amount}><Money value={h.sifTotalFils} /></dd>
        </div>
      </dl>
    </Card>
  );
}

type Verdict = "passed" | "held" | "fix";

/** The status tone of each verdict: the word always carries it too. */
const TONE = { passed: "positive", held: "info", fix: "attention" } as const;

/**
 * The checks, each said in a word as well as a mark (Passed, Held,
 * Fix), every one derived from the run: nobody trusts a tick that
 * nothing backs.
 */
export function SignChecks() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const d = useRunDetail();
  const h = data.headline();
  const moved = d.people.filter((p) => p.significant);
  const explained = moved.every((p) => p.reasons.length > 0);
  const diff = d.totals.net - d.prev.net;
  const sum = d.people.reduce((a, p) => a + p.change, 0n);
  const heldNames = d.people.filter((p) => !p.inFile)
    .map((p) => p.name);
  const open = openIssues(data, state).filter((i) => !isBlocking(i)).length;
  const n = (v: number): string => formatNumber(v, lang);
  const rows: { key: string; title: string; sub: string; v: Verdict }[] = [
    { key: "pay", title: t("payrun.checkSalary"), v: "passed",
      sub: t("payrun.checkSalarySub", { n: n(h.headcount) }) },
    { key: "acct", title: t("payrun.checkAccounts"),
      v: heldNames.length === 0 ? "passed" : "held",
      sub: heldNames.length === 0 ? t("payrun.checkAccountsOk")
        : t("payrun.checkAccountsHeld", { names: heldNames.join(", ") }) },
    { key: "why", title: t("payrun.checkExplained"),
      v: explained ? "passed" : "fix",
      sub: t("payrun.checkExplainedSub", { n: n(moved.length) }) },
    { key: "rev", title: t("payrun.checkReviewed"),
      v: open === 0 ? "passed" : "fix",
      sub: open === 0 ? t("payrun.allChecked")
        : t("payrun.openChecks", { count: open }) },
    { key: "tie", title: t("payrun.checkTies"),
      v: diff === sum ? "passed" : "fix",
      sub: t("payrun.checkTiesSub", { n: n(moved.length) }) },
  ];
  const clear = rows.filter((r) => r.v === "passed").length;
  const word: Record<Verdict, string> = { passed: t("payrun.checkPassed"),
    held: t("payrun.checkHeld"), fix: t("payrun.checkFix") };
  return (
    <Card variant="flat" as="section" labelledBy="sign-checks"
      className={s.blockCard}>
      <SectionHeader id="sign-checks" title={t("payrun.checksTitle")}
        sub={t("payrun.checksClear", { ok: n(clear), all: n(rows.length) })} />
      <ul className={s.rows}>
        {rows.map((r) => (
          // The row opens the step that shows what it checked.
          <LinkItem key={r.key} className={s.row}
            href={hrefOf("pay-run", r.key === "acct" || r.key === "rev" ||
              r.v !== "passed" ? "fix" : "review")}>
            <div>
              <p className={s.rowTitle}>{r.title}</p>
              <p className={s.note}>{r.sub}</p>
            </div>
            <span className={s.word} data-verdict={r.v}>
              <StatusChip tone={TONE[r.v]} quiet>
                {r.v === "passed" ? word[r.v] : (
                  <a href={hrefOf("pay-run", "fix")}>{word[r.v]}</a>
                )}
              </StatusChip>
            </span>
          </LinkItem>
        ))}
      </ul>
    </Card>
  );
}

/** "What changed since September": the people whose pay moved. */
export function SignChanges() {
  const { lang, t } = useLocale();
  const d = useRunDetail();
  const month = monthName(d.prevMonth, lang);
  const moved = d.people.filter((p) => p.significant)
    .sort((a, b) => (b.change < 0n ? -b.change : b.change) >
      (a.change < 0n ? -a.change : a.change) ? 1 : -1);
  return (
    <Card variant="flat" as="section" labelledBy="sign-changes"
      className={s.blockCard}>
      <SectionHeader id="sign-changes"
        title={t("payrun.changedTitle", { month })}
        action={<a className={s.link} href={hrefOf("pay-run", "review")}>
          {t("payrun.signAllChanges")}
        </a>} />
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th scope="col">{t("payrun.colPerson")}</th>
              <th scope="col">{t("payrun.colReason")}</th>
              <th scope="col" className={s.end}>{t("payrun.colEffect")}</th>
            </tr>
          </thead>
          <tbody>
            {moved.slice(0, ROWS).map((p) => (
              <tr key={p.id}>
                <td>
                  <span className={s.person}>
                    <Avatar id={p.id} name={p.name} size={32} />
                    <a href={hrefOf("people", p.id)}>{p.name}</a>
                  </span>
                </td>
                <td className={s.note}>{p.reasons.join("; ")}</td>
                <td className={s.end}><SignedMoney value={p.change} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
