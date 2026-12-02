import { Suspense } from "react";
import type { Explanation } from "../components/explain/types";

import { useLiveExplain } from "../demo/live-explain-load";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useRunDetail } from "../demo/useRunDetail";
import { formatMonthName, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { usePay } from "../pay/load";
import {
  bandHref,
  bandTotal,
  expiryCounts,
  inBandRows,
} from "../people/expiry/model";
import { queueRows, requestIsOpen } from "../people/papers/model";
import { Sparkline } from "../reports/dash/Sparkline";
import { Money } from "../ui/Money";
import { Skeleton } from "../ui/Skeleton";
import {
  gmBoard,
  hrBoard,
  hrHandling,
  type HrHandling,
} from "./board/tiles";
import { Facts } from "./today/Facts";
import { useListExplain } from "./today/listExplainLoad";
import { Provenance } from "./today/Provenance";

/** Weeks the documents and requests lines cover. */
const WEEKS = 8;
/** Documents counted as expiring: within 30 days, or already ended. */
const SOON = 30;

interface Whys {
  docs?: Explanation;
  asks?: Explanation;
}

/**
 * Four facts under the spine, each tile a link to where it is made and
 * each figure a button that opens how it is worked out: people on
 * payroll (the months' headcount as a hairline), held pay, documents
 * expiring in 30 days (the next eight weeks) and requests open (the
 * last eight weeks raised); the GM, who works no staff requests, reads
 * what HR is handling there instead. A tile without a real series draws no line
 * rather than an invented one. Amounts go through <Money/>, so Hide
 * amounts masks them. The count workings load as a chunk; until then
 * the counts show plain.
 */
export function Kpis() {
  return (
    <Suspense fallback={<Strip whys={{}} />}>
      <Explained />
    </Suspense>
  );
}

function Explained() {
  const { t } = useLocale();
  const live = useLiveExplain();
  const list = useListExplain();
  const { scope } = useRunDetail();
  const { data, state } = useDemo();
  const docs = inBandRows(data, "due-30", data.expiry.feed());
  const asks = openAsks(data, state);
  // The GM's board has no staff requests: the tile counts decisions.
  const gm = state.role === "gm";
  return (
    <Strip whys={{
      docs: live.bandExplain(docs, "Expired or due in 30 days",
        `ends within ${SOON} days or has already ended`, scope),
      asks: gm ? handlingWhy(list, hrHandling(data, state), scope, t)
        : list.listExplain({ id: "home:requests-open",
        title: t("swW2G.kpReqOpen"), subject: "Staff requests",
        summary: "Each staff request not yet done or declined, counted " +
          "once.", resultLabel: "Open", scope,
        items: asks.map((r) => `${r.title}, ` +
          data.employee(r.employeeId).name.en) }) }} />
  );
}

type Ctx = ReturnType<typeof useDemo>;

/** What HR is handling, as the three counts it adds up. */
function handlingWhy(list: ReturnType<typeof useListExplain>,
  h: HrHandling, scope: string, t: (k: MessageKey) => string)
  : Explanation {
  return list.countsExplain({ id: "home:hr-handling",
    title: t("swW2G.kpHrHandling"), subject: "HR's own work",
    summary: "Documents expiring, government cases and anomaly checks " +
      "that HR owns and is working on, added up.",
    resultLabel: "Handling", scope, parts: [
      { text: t("swW2G.kpDocsExpiring"), n: h.parts.docs },
      { text: t("swW2G.kpGovCases"), n: h.parts.gov },
      { text: t("swW2G.kpAnomaly"), n: h.parts.found }] });
}

function openAsks(d: Ctx["data"], s: Ctx["state"]) {
  return queueRows(d, s).filter(requestIsOpen);
}

function Strip(p: { whys: Whys }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const run = useRunDetail();
  const h = data.headline();
  const today = data.board.today();
  // The papers the list counts (people's and the company's), by band.
  const bands = expiryCounts(data).byBucket;
  const papers = data.expiry.feed();
  const ahead = Array.from({ length: WEEKS }, (_, w) =>
    papers.filter((d) => d.daysLeft >= w * 7 && d.daysLeft < w * 7 + 7)
      .length);
  const gm = state.role === "gm";
  const handling = hrHandling(data, state);
  const raised = gm ? []
    : openAsks(data, state).map((r) => r.waiting ?? 0);
  const behind = Array.from({ length: WEEKS }, (_, w) => raised.filter(
    (n) => n >= (WEEKS - 1 - w) * 7 && n < (WEEKS - w) * 7).length);
  const tiles = state.role === "gm" ? gmBoard(data, state)
    : hrBoard(data, state);
  const asks = tiles.find((x) => x.id === "requests");
  const n = (v: number): string => formatNumber(v, lang);
  const month = formatMonthName(h.runMonth, lang);
  return (
    <Facts label={t("home.kpiLabel")} facts={[
      { id: "staff", href: hrefOf("people"), label: t("home.kpiStaff"),
        value: n(h.headcount), why: run.explain["run:people"],
        sub: t("home.kpiStaffSub", { n: n(today.present) }),
        line: <Suspense fallback={<Skeleton type={12} width="6ch" />}>
          <Headcount /></Suspense> },
      { id: "held", href: hrefOf("pay-run", "fix"), label: t("home.kpiHeld"),
        value: <Money value={h.heldNetFils} size="lg" />,
        why: run.explain["run:held"],
        sub: t("home.kpiHeldSub", { count: h.headcount - h.sifPeople }),
        line: null },
      { id: "docs", href: bandHref("due-30"), label: t("home.kpiDocs"),
        value: n(bandTotal(data, "due-30")), why: p.whys.docs,
        sub: t("home.kpiDocsSub", { expired: n(bands.expired),
          next: n(bands["30"]) }),
        line: ahead.some((x) => x > 0)
          ? <Sparkline series={ahead} /> : null },
      gm ? { id: "handling", href: handling.href,
        label: t("home.factHrHandling"), value: n(handling.count),
        why: p.whys.asks, sub: handling.text.replace(/^[^:]*:\s*/, ""),
        line: null }
        : { id: "asks", href: asks?.href ?? hrefOf("people"),
          label: t("home.kpiAsks"), value: n(asks?.count ?? 0),
          why: p.whys.asks, sub: asks?.worst ?? "",
          line: behind.some((x) => x > 0)
            ? <Sparkline series={behind} /> : null },
    ]} foot={<Provenance source={t("home.srcFacts", { month })} />} />
  );
}

function Headcount() {
  const { runs } = usePay();
  const series = runs.map((r) => r.headcount);
  return series.length > 1 ? <Sparkline series={series} /> : null;
}
