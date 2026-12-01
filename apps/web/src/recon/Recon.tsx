import { seatOf } from "../nav/seats";
import type { ReconPeriod } from "../demo/data/recon-types";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Outside } from "../shell/Outside";
import { PageFoot, PageHead } from "../ui/templates";
import { ReconLedger } from "../ledger/PaidCard";
import { ExceptionPage } from "./ExceptionPage";
import { Exceptions } from "./Exceptions";
import { ReconDownloads } from "./ReconDownloads";
import { LoadStep } from "./LoadStep";
import { PayablesLink } from "./PayablesLink";
import {
  CURRENT,
  maySee,
  parsePeriod,
  periodHref,
  statusWord,
  useRecon,
} from "./model";
import { ReturnedLines } from "./ReturnedLines";
import { Rules } from "./Rules";
import { Summary } from "./Summary";
import { Tie } from "./Tie";
import { TwoColumn } from "./TwoColumn";
import s from "./recon.module.css";

/** The two months, as chips: October (this run) and September. */
function Periods(p: { period: ReconPeriod }) {
  const { t } = useLocale();
  const { data } = useDemo();
  return (
    <nav className={s.periods} aria-label={t("swRecon.reconMonth")}>
      {data.recon.periods.map((x) => (
        <a key={x} href={periodHref(x)} className={s.chip}
          aria-current={x === p.period ? "page" : undefined}>
          {data.recon.label(x)}</a>
      ))}
    </nav>
  );
}

function Overview(p: { period: ReconPeriod }) {
  const { lang, t } = useLocale();
  const r = useRecon(p.period);
  return (
    <div className={s.page}>
      <PageHead title={t("swRecon.reconTitle")}
        lede={t("swRecon.reconLede", { label: r.label })}
        crumbs={[{ label: t("swRecon.reconPay"), href: hrefOf("s", "pay") }]}
        state={{ word: statusWord(r.status, r.result.counts.open),
          tone: r.status === "open" ? "warning"
            : r.status === "signed" ? "success" : "neutral" }}
        meta={r.loaded === null ? undefined : t("swRecon.reconStatement",
          { date: formatDate(r.statement.to, lang) })}
        actions={r.loaded === null ? undefined
          : <ReconDownloads period={p.period} />} />
      <Periods period={p.period} />
      <div className={s.halves}>
        <Summary period={p.period} />
        <Tie period={p.period} />
      </div>
      {p.period === CURRENT && <ReconLedger />}
      <LoadStep period={p.period} />
      <Exceptions period={p.period} />
      <PayablesLink period={p.period} />
      <ReturnedLines period={p.period} />
      <TwoColumn period={p.period} />
      <Rules period={p.period} />
      <PageFoot />
    </div>
  );
}

/**
 * `#/pay-run/recon[/<month>[/<exception>]]`. Pay records are HR's and
 * the General manager's: everyone else, the IT manager included, is
 * outside the view.
 */
export function Recon(p: { rest: string[] }) {
  const { state } = useDemo();
  if (!maySee(seatOf(state))) return <Outside />;
  const first = p.rest[1];
  const period = parsePeriod(first) ?? CURRENT;
  const id = parsePeriod(first) === null ? first : p.rest[2];
  return id === undefined ? <Overview period={period} />
    : <ExceptionPage period={period} id={id} />;
}
