import { hrefOf } from "../demo/route";
import { Card } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { Agencies } from "./Agencies";
import { useTemp } from "./ctx";
import { Invoices } from "./Invoices";
import { seesAgencies, seesPay, seesSchedule, seesSheets } from "./model";
import { Schedule } from "./Schedule";
import { Sheets } from "./Sheets";
import s from "./tempstaff.module.css";
import { Workers } from "./Workers";

/**
 * `#/tempstaff`: temp-worker staffing.
 *
 *   #/tempstaff            agencies and the licence checks recorded
 *   #/tempstaff/workers    the temps (HR and General manager)
 *   #/tempstaff/schedule   the week, per day and site
 *   #/tempstaff/sheets     hours entered, signed off or declined
 *   #/tempstaff/invoices   the invoice check per agency and period
 *
 * The IT manager sees the agencies and how many temps are on each day,
 * and nothing with pay or hours. A manager sees their own site.
 */
const PAGES = ["agencies", "workers", "schedule", "sheets",
  "invoices"] as const;
type Page = (typeof PAGES)[number];

export function TempView(p: ViewProps) {
  const { tx, state } = useTemp();
  const at = (p.rest[0] ?? "agencies") as Page;
  const may: Record<Page, boolean> = { agencies: seesAgencies(state),
    workers: seesPay(state), schedule: seesSchedule(state),
    sheets: seesSheets(state), invoices: seesPay(state) };
  const page: Page = PAGES.includes(at) ? at : "agencies";
  return (
    <section className={s.frame} aria-labelledby="tmp-h">
      <PageHead id="tmp-h" title={tx("title")} lede={tx("lede")} />
      <div className={s.stack}>
        {state.role === "employee" ? (
          <Card informational variant="tinted" tone="info" pad="md">
            <p className={s.body} role="status" data-testid="temp-outside">
              {tx("outside")}</p>
          </Card>
        ) : (<>
          <nav className={s.tabs} aria-label={tx("title")}>
            {PAGES.filter((x) => may[x]).map((x) => (
              <a key={x} className={s.tab} href={x === "agencies"
                ? hrefOf("tempstaff") : hrefOf("tempstaff", x)}
              {...(x === page ? { "aria-current": "page" as const } : {})}>
                {tx(`tab_${x}`)}</a>))}
          </nav>
          {!may[page] ? (
            <Card informational variant="tinted" tone="info" pad="md">
              <p className={s.body} role="status" data-testid="temp-outside">
                {tx("outsideTab")}</p>
            </Card>
          ) : page === "agencies" ? <Agencies />
            : page === "workers" ? <Workers />
              : page === "schedule" ? <Schedule />
                : page === "sheets" ? <Sheets /> : <Invoices />}
        </>)}
      </div>
      <PageFoot />
    </section>
  );
}
