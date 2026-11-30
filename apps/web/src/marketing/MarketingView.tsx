import type { ViewProps } from "../kernel/ui";
import { Page } from "./bits";
import { Audiences } from "./Audiences";
import { CalendarView } from "./Calendar";
import { Campaigns } from "./Campaigns";
import { Events } from "./Events";
import { Forms } from "./Forms";
import { Leads } from "./Leads";
import { Links } from "./Links";
import { Overview } from "./Overview";
import { Performance } from "./Performance";
import { Templates } from "./Templates";
import { useMarketing } from "./useMarketing";
import s from "./marketing.module.css";

/** `#/marketing/...`: the one view of the module; it guards the seat.
 * Each area gets the rest of the path (`campaigns/camp-0001`...). */
export function MarketingView(p: ViewProps) {
  const mkt = useMarketing();
  const [a, ...rest] = p.rest;
  if (!mkt.allowed) {
    return <Page title={mkt.say("core.na.title")}>
      <p className={s.muted}>{mkt.say("core.na.body")}</p></Page>;
  }
  switch (a) {
    case "campaigns": return <Campaigns mkt={mkt} rest={rest} />;
    case "templates": return <Templates mkt={mkt} rest={rest} />;
    case "audiences": return <Audiences mkt={mkt} rest={rest} />;
    case "forms": return <Forms mkt={mkt} rest={rest} />;
    case "links": return <Links mkt={mkt} rest={rest} />;
    case "leads": return <Leads mkt={mkt} rest={rest} />;
    case "events": return <Events mkt={mkt} rest={rest} />;
    case "calendar": return <CalendarView mkt={mkt} rest={rest} />;
    case "performance": return <Performance mkt={mkt} rest={rest} />;
    default: return <Overview mkt={mkt} rest={rest} />;
  }
}
