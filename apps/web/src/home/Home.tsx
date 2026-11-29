import { Suspense } from "react";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../views";
import { AccessToSign } from "../people/requests/ToSign";
import { Approvals } from "./Approvals";
import { HomeBoard } from "./board/HomeBoard";
import { Departments } from "./Departments";
import { EmployeeHome } from "./EmployeeHome";
import { Expiries } from "./Expiries";
import { Inbox } from "./inbox/Inbox";
import { NoticesPage, NoticePage, TasksPage } from "./inbox/InboxPages";
import { IssueList } from "./IssueList";
import { ItHome } from "./ItHome";
import { MakeUp } from "./MakeUp";
import { ManagerHome } from "./ManagerHome";
import { PayRunHero } from "./PayRunHero";
import { NetTrend } from "./NetTrend";
import { PeopleStrip } from "./PeopleStrip";
import { SeatBoards } from "./seat/SeatBoards";
import { Setup } from "./Setup";
import { usePhone } from "./usePhone";
import { WaitingList } from "./WaitingList";
import nt from "./NetTrend.module.css";
import s from "./Home.module.css";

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
  const phone = usePhone();
  const page = p.rest?.[0];
  if (page === "tasks") {
    return <TasksPage key={p.rest?.[1] ?? ""} tone={p.rest?.[1]} />;
  }
  if (page === "notices") {
    const id = p.rest?.[1];
    return id === undefined ? <NoticesPage /> : <NoticePage id={id} />;
  }
  if (page === "sign") return <AccessToSign />;
  if (state.role === "employee") {
    return <EmployeeHome above={<SeatBoards />} />;
  }
  if (state.role === "manager") {
    return <ManagerHome above={<SeatBoards />} />;
  }
  if (state.role === "it") return <ItHome />;
  return (
    <div className={s.page}>
      {/* A role switch starts the card afresh (the slot keeps no height
        from the form someone else opened). */}
      <PayRunHero key={state.role} />
      <HomeBoard />
      {phone && <WaitingList />}
      <PeopleStrip />
      {phone && (
        <Suspense fallback={<div className={nt.placeholder} />}>
          <div className={s.trend}><NetTrend /></div>
        </Suspense>
      )}
      <div className={s.grid}>
        <IssueList />
        <Approvals />
      </div>
      <div className={s.below}>
        <MakeUp />
        <div className={s.side}>
          <Setup />
          <Expiries />
        </div>
      </div>
      <Inbox />
      <Departments />
    </div>
  );
}
