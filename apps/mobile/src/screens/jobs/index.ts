import type { ComponentType } from "react";
import type { JobId } from "../../core/views";
import { TodayScreen } from "./TodayScreen";
import { LeaveScreen } from "./LeaveScreen";
import { PayslipsScreen } from "./PayslipsScreen";
import { RequestsScreen } from "./RequestsScreen";
import { AnnouncementsScreen } from "./AnnouncementsScreen";
import { MessagesScreen } from "./MessagesScreen";
import { TasksScreen } from "./TasksScreen";
import { SignScreen } from "./SignScreen";
import { PapersScreen } from "./PapersScreen";
import { ApprovalsScreen } from "./ApprovalsScreen";
import { AwayScreen } from "./AwayScreen";
import { TeamScreen } from "./TeamScreen";
import { WaitingScreen } from "./WaitingScreen";
import { ExpiriesScreen } from "./ExpiriesScreen";

export { PayslipDetailScreen } from "./PayslipDetailScreen";
export { PlaceholderJob } from "./PlaceholderJob";

/** Job screens read their route (and item id) from useNav(). */
export const JOB_SCREENS: Record<JobId, ComponentType> = {
  today: TodayScreen,
  leave: LeaveScreen,
  payslips: PayslipsScreen,
  requests: RequestsScreen,
  announcements: AnnouncementsScreen,
  messages: MessagesScreen,
  tasks: TasksScreen,
  sign: SignScreen,
  papers: PapersScreen,
  approvals: ApprovalsScreen,
  away: AwayScreen,
  team: TeamScreen,
  waiting: WaitingScreen,
  expiries: ExpiriesScreen,
};
