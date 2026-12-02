import type { Fils } from "@payroll/engine";
import { useEffect } from "react";
import {
  ExplainLink,
  Explainable,
  Footnote,
} from "../components/explain";
import type { PayslipLineView, PayslipView } from "../demo/data/people-types";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { canSeePay, personFor } from "../demo/time-off";
import { mayOpen } from "../nav/registry";
import { formatDayMonth, formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import { PrintPdf, type PdfDoc } from "../pdf";
import { createT } from "../i18n/t";
import type { Lang } from "../i18n/types";
import { DownloadDoc } from "../ui/DownloadDoc";
import { explainWords } from "../pdf/words";
import { payslipPdf } from "./payslip-pdf";
import { AskName, AskProvider } from "../me/ask/AskLine";
import type { LineRef } from "../me/ask/line";
import { dayText, lineLabel } from "./words";
import p from "./page.module.css";
import { NextSlipNote } from "../payfx/NextRun";
import { SplitSlipNote } from "../selpay/SlipNote";
import s from "./Payslip.module.css";
import dp from "../ui/depth.module.css";
import { LinkItem } from "../ui/RowLink";
import { useFirstReveal } from "../ui/firstReveal";
import { Avatar, Card, SectionHeader, StatTile } from "../ui/kit";
import { seatOf } from "../nav/seats";
import { pensionFoot, PensionSlip } from "../pension/SlipLines";
import { usePensionRow } from "../pension/use";
import { useWords as usePensionWords } from "../pension/words";

/** Lines whose figure is worked out, not copied from the contract. */
const DERIVED = new Set(["overtime", "rest-day", "holiday",
  "leave-encashment", "loan", "gpssa", "back-pay"]);

/** Paper is light: print in the light theme, whatever the screen's. */
function usePaperTheme(): void {
  useEffect(() => {
    const html = document.documentElement;
    let was: string | undefined;
    const before = (): void => {
      was = html.dataset["theme"];
      html.dataset["theme"] = "light";
    };
    const after = (): void => {
      if (was !== undefined) html.dataset["theme"] = was;
    };
    addEventListener("beforeprint", before);
    addEventListener("afterprint", after);
    return () => {
      removeEventListener("beforeprint", before);
      removeEventListener("afterprint", after);
    };
  }, []);
}

/** The last four digits of a masked IBAN, as "•••• 0017". */
export function lastFour(masked: string | null): string | null {
  const m = masked?.match(/(\d{4})\s*$/);
  return m?.[1] === undefined ? null : `•••• ${m[1]}`;
}

/**
 * The month's payslip as a document on 8 of 12 columns: the employer,
 * the person and the period on its top edge, net pay as the display
 * figure, then earnings, deductions and a bold net row. Beside it, on
 * 4 columns: where the pay went, Print and how net pay is worked out.
 * Every figure opens its working; the dotted rule marks only the
 * figures that are worked out (overtime, a capped loan, totals), so it
 * stays a hint and not a texture. Print prints the document alone.
 */
export function Payslip(q: { id: string; month?: string | undefined }) {
  const { lang, t } = useLocale();
  usePaperTheme();
  const { data, state } = useDemo();
  const x = data.people.person(q.id);
  const now = data.headline().runMonth;
  // A month before the current one is read from the payroll history.
  const past = q.month !== undefined && q.month !== now;
  const slip = past ? data.people.pastPayslip(q.id, q.month ?? "")
    : data.people.payslip(q.id);
  if (x === null) return null;
  const month = formatMonth(past ? q.month ?? now : now, lang);
  const allowed = canSeePay(data, state, q.id);
  return (
    <div className={`${p.page} ${p.headed}`}>
      <PageHead title={past ? t("people.pastSlipTitle", { month })
        : t("people.payslipTitle", { month })}
        {...(past ? { lede: t("people.pastSlipLede") } : {})}
        crumbs={[
          ...(state.role === "employee" ? []
            : [{ label: t("people.back"), href: hrefOf("people") }]),
          { label: x.name[lang], href: hrefOf("people", q.id) },
        ]}
        {...(allowed && slip !== null ? { state: past
          ? { word: t("people.pastSlipPaid") } : slip.held !== null
            ? { word: t("people.slipHeld"), tone: "warning" as const }
            : { word: t("people.slipIssued") } } : {})} />
      {!allowed ? (
        <p className={p.empty}>{t("people.payslipPrivate")}</p>
      ) : slip === null ? (
        <p className={p.empty}>{t("people.noPayslip", { month })}</p>
      ) : (
        <AskProvider slip={slip}>
          <div className={s.layout}>
            <Slip slip={slip} past={past} />
            <Aside slip={slip} past={past} />
          </div>
          {!past && <NextSlipNote employeeId={slip.employeeId} />}
          {!past && <SplitSlipNote employeeId={slip.employeeId} />}
        </AskProvider>
      )}
      <Footnote />
    </div>
  );
}

/** The pension and DEWS lines for the PDF; undefined while settings off. */
function pensionPdf(row: ReturnType<typeof usePensionRow>,
  say: ReturnType<typeof usePensionWords>, lang: "en" | "ar") {
  if (row === null) return undefined;
  const o = row.pension;
  const d = row.dews;
  const kvs: [string, { fils: Fils } | string][] = [];
  if (o.status === "computed") {
    kvs.push([say("slip.employee"), { fils: o.employee }],
      [say("slip.netAfter"), { fils: o.netAfter }],
      [say("slip.employer"), { fils: o.employerPayable }],
      [say("slip.gov"), { fils: o.govSupport }]);
  }
  if (d.status === "computed") {
    kvs.push([say("slip.dews"), { fils: d.result.amount }],
      [say("slip.due", { date: dayText(d.result.dueBy, lang) }), ""]);
  }
  const g = row.gcc;
  if (g.status === "computed") {
    kvs.push([say("slip.gccEmployee"), { fils: g.result.employee }],
      [say("slip.gccEmployer"), { fils: g.result.employer }]);
  } else if (g.status === "not-computed") {
    kvs.push([say("slip.gccEmployee"), g.reason[lang]]);
  }
  return kvs.length === 0 ? undefined
    : { heading: say("slip.title"), kvs };
}

/** Beside the document: where the pay went, Print, the working. */
function Aside(q: { slip: PayslipView; past: boolean }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const x = data.people.person(q.slip.employeeId);
  // Paid to opens where the bank details are kept; Paid on the month's
  // pay run where the role may open it (dc3).
  const toHref = personFor(data, state.role) === q.slip.employeeId
    ? hrefOf("me", "profile") : hrefOf("people", q.slip.employeeId);
  const onHref = mayOpen(seatOf(state), { section: "pay-run", rest: ["runs"] })
    ? hrefOf("pay-run", "runs") : undefined;
  const to = lastFour(x?.ibanMasked ?? null);
  const day = formatDayMonth(data.payCalendar().payday, lang);
  const net = useExplained(q.slip, q.slip.netTraceId, t("people.net"));
  const pensionRow = usePensionRow(q.slip.employeeId);
  const row = q.past ? null : pensionRow;
  const pw = usePensionWords();
  const slipDoc = () => payslipPdf({ slip: q.slip,
    extra: pensionPdf(row, pw, lang),
    name: x?.name[lang] ?? "", role: x?.role[lang] ?? "",
    number: x?.number ?? "", lang, t,
    month: formatMonth(q.slip.month, lang),
    paidTo: q.slip.held !== null ? t("people.held") : to ??
      t("people.ibanMissing"),
    net: { explanation: net, words: explainWords(t, lang) } });
  return (
    <aside className={s.aside} aria-label={t("people.slipAside")}>
      <Card container pad="md"><div className={s.asideBody}>
        <dl className={s.asideFacts}>
          <div>
            <dt>{t("people.paidTo")}</dt>
            <dd><a className={s.asideLink} href={toHref}>
              {q.slip.held !== null ? t("people.held")
                : to === null ? t("people.ibanMissing")
                  : <span dir="ltr" className="tabular">{to}</span>}</a></dd>
          </div>
          {q.slip.held === null && !q.past && (
            <div>
              <dt>{t("people.paidOn")}</dt>
              <dd>{onHref === undefined ? day
                : <a className={s.asideLink} href={onHref}>{day}</a>}</dd>
            </div>
          )}
        </dl>
        <DownloadDoc menu={false} doc={slipDoc} />
        <PrintPdf doc={slipDoc} label={t("people.print")}
          className={[b.btn, b.secondary, p.tall, s.print].join(" ")} />
        <ExplainLink explanation={net} className={s.asideLink}>
          {t("people.howNet")}
        </ExplainLink>
      </div></Card>
      <Months slip={q.slip} past={q.past} />
    </aside>
  );
}

/**
 * This month against the months before it: net pay as a short bar
 * each (grey, this month in ink), newest first. Past months come from
 * the payroll history, net only.
 */
function Months(q: { slip: PayslipView; past: boolean }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const before = data.home.payslips(q.slip.employeeId);
  const past = before.slice(q.past ? -9 : -5).reverse();
  const cur = q.past ? data.people.payslip(q.slip.employeeId) : q.slip;
  if (past.length === 0) return null;
  const rows = [...(cur === null ? [] : [{ month: cur.month,
    grossFils: cur.grossFils, netFils: cur.netFils,
    now: !q.past, current: true }]),
  ...past.map((x) => ({ ...x, now: q.past && x.month === q.slip.month,
    current: false }))];
  const max = rows.reduce((m, x) => (x.netFils > m ? x.netFils : m), 1n);
  return (
    <Card as="section" labelledBy="slip-months" pad="md" container
      className={s.months}>
      <SectionHeader level={2} id="slip-months"
        title={t("people.slipMonths")} />
      <ol className={s.monthList}>
        {rows.map((x) => (
          <LinkItem key={x.month} className={s.month} data-now={x.now}
            href={x.current ? hrefOf("people", q.slip.employeeId, "payslip")
              : hrefOf("people", q.slip.employeeId, "payslip", x.month)}>
            <span className={s.monthName}>{formatMonth(x.month, lang)}</span>
            <Money value={x.netFils} size="sm" tween={false} />
            <span className={s.monthBar} aria-hidden="true">
              <span style={{ inlineSize: `${Number(
                (x.netFils * 1000n) / max) / 10}%` }} />
            </span>
          </LinkItem>
        ))}
      </ol>
    </Card>
  );
}

/** The shared panel's explanation for one line of this payslip. */
function useExplained(slip: PayslipView, traceId: string, label: string) {
  const { lang } = useLocale();
  const { data } = useDemo();
  return data.people.explain(slip.id, traceId, label, lang);
}

function Line(q: { slip: PayslipView; line: PayslipLineView }) {
  const { t } = useLocale();
  const label = lineLabel(q.line, t);
  const ex = useExplained(q.slip, q.line.traceId, label);
  const derived = DERIVED.has(q.line.kind) || DERIVED.has(q.line.code ?? "");
  const ref: LineRef = { traceId: q.line.traceId, label,
    kind: q.line.code ?? q.line.kind, group: q.line.group,
    amountFils: q.line.amountFils };
  return (
    <div className={s.line}>
      <dt><AskName line={ref} /></dt>
      <dd>
        <Explainable explanation={ex}
          className={derived ? undefined : s.plain}>
          <Money value={q.line.amountFils} tween={false} />
        </Explainable>
      </dd>
    </div>
  );
}

/** A national's pension: not computed, said where the line would be. */
function Pension(q: { slip: PayslipView; traceId: string }) {
  const { t } = useLocale();
  const label = t("people.pensionNote");
  const ex = useExplained(q.slip, q.traceId, label);
  return (
    <div className={s.line}>
      <dt>{label}</dt>
      <dd>
        <Explainable explanation={ex}>
          <span className={s.notComputed}>{t("people.notComputed")}</span>
        </Explainable>
      </dd>
    </div>
  );
}

function Total(q: { slip: PayslipView; traceId: string; label: string;
  value: PayslipView["netFils"]; kind: "gross" | "deductions" | "net";
  strong?: boolean }) {
  const ex = useExplained(q.slip, q.traceId, q.label);
  const ref: LineRef = { traceId: q.traceId, label: q.label, kind: q.kind,
    group: q.kind, amountFils: q.value };
  return (
    <div className={s.total} data-strong={q.strong === true}>
      <dt><AskName line={ref} /></dt>
      <dd>
        <Explainable explanation={ex}>
          <Money value={q.value} size={q.strong === true ? "lg" : "md"}
            tween={false} />
        </Explainable>
      </dd>
    </div>
  );
}

/** Net pay first, as the display figure: the number a payslip is for. */
function NetHero(q: { slip: PayslipView; depth?: string | undefined }) {
  const { t } = useLocale();
  const label = t("people.net");
  const ex = useExplained(q.slip, q.slip.netTraceId, label);
  // The figure opens its working, so the tile is not informational.
  return (
    <StatTile flat informational={false} label={label}
      className={q.depth}
      value={<Explainable explanation={ex} className={s.heroFigure}>
        <Money value={q.slip.netFils} size="hero" tween={false} />
      </Explainable>} />
  );
}

function Slip(q: { slip: PayslipView; past: boolean }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const slip = q.slip;
  const x = data.people.person(slip.employeeId);
  const earnings = slip.lines.filter((l) => l.group === "earning");
  const deductions = slip.lines.filter((l) => l.group === "deduction");
  // The header and the net figure tip up into place, once per load.
  const first = useFirstReveal("payslip-head");
  // Pension and DEWS on top of the run: null while both settings are
  // off, so the payslip is exactly the run's.
  const pensionRow = usePensionRow(slip.employeeId);
  const pr = q.past ? null : pensionRow;
  const foot = pensionFoot(pr, usePensionWords(), lang);
  const computed = pr?.pension.status === "computed";
  return (
    <Card as="article" pad="lg" className={s.slip}
      ariaLabel={t("people.payslipTitle",
        { month: formatMonth(slip.month, lang) })}>
      <div className={s.sheet}>
        <header className={`${s.docHead} ${first ? dp.depth : ""}`}>
          <span className={s.employer}>{data.companyName[lang]}</span>
          <span className={s.period}>{t("people.period", {
            from: dayText(slip.payStart, lang),
            to: dayText(slip.payEnd, lang) })}</span>
          <span className={s.person}>
            <Avatar id={slip.employeeId} name={x?.name[lang] ?? ""}
              size={40} />
            <span>{x?.name[lang]}</span>
          </span>
          <span className={s.meta}>
            {x?.role[lang]} · <span className="tabular">{x?.number}</span>
            {slip.unpaidDays > 0 && <> · {t("people.unpaidDays",
              { count: slip.unpaidDays })}</>}
          </span>
        </header>
        <NetHero slip={slip}
          depth={first ? `${dp.depth} ${dp.later}` : undefined} />
        <Card as="section" labelledBy="slip-earn" variant="flat" pad="md">
          <SectionHeader level={2} id="slip-earn"
            title={t("people.earnings")} />
          <dl className={s.lines}>
            {earnings.map((l) => <Line key={l.traceId} slip={slip} line={l} />)}
            <Total slip={slip} traceId={slip.grossTraceId}
              label={t("people.gross")} value={slip.grossFils}
              kind="gross" />
          </dl>
        </Card>
        <Card as="section" labelledBy="slip-ded" variant="flat" pad="md">
          <SectionHeader level={2} id="slip-ded"
            title={t("people.deductions")} />
          {deductions.length === 0 && slip.pension === null && (
            <p className={s.none}>{t("people.noDeductions")}</p>
          )}
          <dl className={s.lines}>
            {deductions.map((l) => (
              <Line key={l.traceId} slip={slip} line={l} />
            ))}
            {slip.pension !== null && !computed && (
              <Pension slip={slip} traceId={slip.pension.traceId} />
            )}
            <Total slip={slip} traceId={slip.deductionsTraceId}
              label={t("people.totalDeductions")}
              value={slip.deductionsFils} kind="deductions" />
          </dl>
        </Card>
        <dl className={s.netBlock}>
          <Total slip={slip} traceId={slip.netTraceId}
            label={t("people.net")} value={slip.netFils} kind="net" strong />
        </dl>
        <PensionSlip row={pr} />
        {(slip.pension !== null || slip.held !== null) && (
          <footer className={s.foot}>
            {slip.pension !== null && <p>{foot ?? slip.pension.text[lang]}
            </p>}
            {slip.held !== null && <p>{t("people.held")}. {slip.held}</p>}
          </footer>
        )}
      </div>
    </Card>
  );
}
