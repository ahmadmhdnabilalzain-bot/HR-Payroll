import { Suspense } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { ViewProps } from "../views";
import { MySchedule, MyTasks } from "../ops/Mine";
import { Loading } from "../ui/templates";
import { MeHome } from "./MeHome";
import { MeMore, MORE_PAGES } from "./MeMore";
import { Cover } from "../home/extra/Cover";
import { MyExpenses } from "../home/extra/MyExpenses";
import { MyKpis } from "../home/extra/MyKpis";
import { MyAppraisal } from "../people/appraisal/MyAppraisal";
import { TeamReviews } from "../home/extra/TeamReviews";
import { MyTimeCard } from "../time/extra/MyTimeCard";
import { ClockPage } from "../clock/ClockPage";
import { MyAttendance } from "../clock/MyAttendance";
import { ReportIncident } from "../time/finish/ReportIncident";
import { MyDocuments } from "./MyDocuments";
import { MySign } from "../people/esign/Esign";
import { MyLeave, MyRequests } from "./MyLeave";
import { MyPayslips } from "./MyPayslips";
import { MyProfile } from "./MyProfile";
import { Policies } from "./policies/Policies";
import { Asks } from "../asks/Asks";
import { MyShifts } from "../shifts/MyShifts";

/**
 * `#/me/<page>`: the viewer's own pages (WP10, map rows E02 to E07):
 * payslips, documents, leave, requests and profile. Each reads the
 * person the current role stands for, never anyone else.
 */
export function Me(p: ViewProps) {
  const { t } = useLocale();
  // `#/me` is the person's own landing page (WALK FIX 15).
  if (p.rest.length === 0) return <MeHome />;
  if (MORE_PAGES.includes(p.rest[0] ?? "")) return <MeMore {...p} />;
  switch (p.rest[0]) {
    case "documents": return <MyDocuments />;
    case "sign": return <MySign />;
    case "leave": return <MyLeave />;
    case "requests": return <MyRequests />;
    case "profile": return <MyProfile />;
    case "cover": return <Cover />;
    case "expenses": return <MyExpenses />;
    case "timecard": return <MyTimeCard />;
    case "clock": return <ClockPage />;
    case "attendance": return <MyAttendance />;
    case "policies": return <Policies rest={p.rest.slice(1)} />;
    case "ask": return <Asks rest={p.rest.slice(1)} />;
    case "kpis": return <MyKpis />;
    case "appraisal": return <MyAppraisal rest={p.rest.slice(1)} />;
    case "shifts": return <MyShifts />;
    case "report-incident": return <ReportIncident />;
    case "team-reviews": return <TeamReviews />;
    case "schedule": return (
      <Suspense fallback={<Loading label={t("swProMeDocs.meLoading")} />}>
        <MySchedule />
      </Suspense>);
    case "tasks": return (
      <Suspense fallback={<Loading label={t("swProMeDocs.meLoading")} />}>
        <MyTasks rest={p.rest} /></Suspense>);
    default: return <MyPayslips />;
  }
}
