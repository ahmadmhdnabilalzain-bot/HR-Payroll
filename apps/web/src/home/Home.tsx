import { PrioritiesPage } from "./PrioritiesPage";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../views";
import { AccessToSign } from "../people/requests/ToSign";
import { EmployeeHome } from "./EmployeeHome";
import { NoticesPage, NoticePage, TasksPage } from "./inbox/InboxPages";
import { ItHome } from "./ItHome";
import { HomeHr } from "./HomeHr";
import { ManagerHome } from "./ManagerHome";
import { SeatBoards } from "./seat/SeatBoards";

/**
 * Home, per role. HR and the GM: can October be paid, and what is the
 * one next step (the sentence leads, the figure supports it, progress,
 * at most three issues, approvals). The IT manager: access, connections
 * and the audit chain. The team manager: the requests waiting for them
 * and their team today. The employee: their own pay day, payslip and
 * leave. Only HR and the GM see company pay. Under the pay run, HR,
 * the GM and the team manager read their priority board (board/).
 * Every Home ends with the role's tasks and notices (`#/home/tasks`,
 * `#/home/notices`).
 */
export function Home(p: Partial<ViewProps>) {
  const { state } = useDemo();
  const page = p.rest?.[0];
  if (page === "tasks") {
    return <TasksPage key={p.rest?.[1] ?? ""} tone={p.rest?.[1]} />;
  }
  if (page === "notices") {
    const id = p.rest?.[1];
    return id === undefined ? <NoticesPage /> : <NoticePage id={id} />;
  }
  if (page === "sign") return <AccessToSign />;
  if (page === "priorities") return <PrioritiesPage />;
  if (state.role === "employee") {
    return <EmployeeHome above={<SeatBoards />} />;
  }
  if (state.role === "manager") {
    return <ManagerHome above={<SeatBoards />} />;
  }
  if (state.role === "it") return <ItHome />;
  return <HomeHr />;
}
