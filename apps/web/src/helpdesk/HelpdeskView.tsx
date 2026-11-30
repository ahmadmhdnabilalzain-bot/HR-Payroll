import type { ViewProps } from "../kernel/ui";
import { ArticleForm, ArticleList, ArticlePage } from "./Articles";
import { Page } from "./bits";
import { Intake } from "./Intake";
import { MyForm, MyPage, MyRequests } from "./My";
import { Overview } from "./Overview";
import { ReportPage, ReportsHome } from "./Reports";
import { SetupPage } from "./SetupPage";
import { TicketList } from "./Tickets";
import { TicketPage } from "./TicketPage";
import { useDesk, type Desk } from "./useDesk";
import { VisitList } from "./Visits";
import s from "./helpdesk.module.css";

function Wall(p: { desk: Desk }) {
  return <Page title={p.desk.say("core.na.title")}>
    <p className={s.muted}>{p.desk.say("core.na.body")}</p></Page>;
}

/** `#/helpdesk/...`: the one view of the module; it guards the seat.
 * Requesters (everyone without a service seat) reach only My requests
 * and the help articles meant for staff. */
export function HelpdeskView(p: ViewProps) {
  const desk = useDesk();
  const [a, b, c] = p.rest;
  if (a === "my") {
    if (b === undefined) return <MyRequests desk={desk} />;
    if (b === "new") return <MyForm desk={desk} />;
    return <MyPage desk={desk} id={b} />;
  }
  if (a === "articles") {
    if (b === undefined) return <ArticleList desk={desk} />;
    if (b === "new") return desk.canManage ? <ArticleForm desk={desk} />
      : <Wall desk={desk} />;
    return c === "edit" && desk.canManage
      ? <ArticleForm desk={desk} id={b} />
      : <ArticlePage desk={desk} id={b} />;
  }
  if (!desk.allowed) return <Wall desk={desk} />;
  switch (a) {
    case "tickets":
      if (b === undefined) return <TicketList desk={desk} />;
      if (b === "queue" && c !== undefined) {
        return <TicketList desk={desk} queueId={c} />;
      }
      return <TicketPage desk={desk} id={b} />;
    case "intake": return desk.canWork ? <Intake desk={desk} />
      : <Wall desk={desk} />;
    case "visits": return <VisitList desk={desk} />;
    case "reports":
      return b === undefined ? <ReportsHome desk={desk} />
        : <ReportPage desk={desk} id={b} />;
    case "setup": return desk.canManage ? <SetupPage desk={desk} />
      : <Wall desk={desk} />;
    default: return <Overview desk={desk} />;
  }
}
