// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { EnCatalog } from "../en";
import type { ArOf } from "../types";
import { absence } from "./absence";
import { common } from "./common";
import { errors } from "./errors";
import { exitdoc } from "./exitdoc";
import { explain } from "./explain";
import { flags } from "./flags";
import { home } from "./home";
import { inbox } from "./inbox";
import { kit } from "./kit";
import { me } from "./me";
import { nav } from "./nav";
import { payfx } from "./payfx";
import { payrun } from "./payrun";
import { people } from "./people";
import { reports } from "./reports";
import { resign } from "./resign";
import { shell } from "./shell";
import { timeoff } from "./timeoff";
import { tpl } from "./tpl";
import { warnings } from "./warnings";
import { welcome } from "./welcome";
import { swIntelPay } from "./swIntelPay";
import { swIntelPeople } from "./swIntelPeople";
import { swIntelOps } from "./swIntelOps";
import { swIntelGov } from "./swIntelGov";
import { swHiring } from "./swHiring";
import { swRequests } from "./swRequests";
import { swPeopleRest } from "./swPeopleRest";
import { swRecruiting } from "./swRecruiting";
import { swSetup } from "./swSetup";
import { swPay } from "./swPay";
import { swReports } from "./swReports";
import { swDesk } from "./swDesk";
import { swShifts } from "./swShifts";
import { swFleetIt } from "./swFleetIt";
import { swOkrOps } from "./swOkrOps";
import { swProMeDocs } from "./swProMeDocs";
import { swRecon } from "./swRecon";
import { swMisc } from "./swMisc";

export const ar: ArOf<EnCatalog> = { absence, common, errors, shell, home,
  people, timeoff, explain, payrun, payfx, reports, tpl, inbox, me, welcome,
  resign, flags, exitdoc, warnings, kit, nav,
  swIntelPay, swIntelPeople, swIntelOps, swIntelGov, swHiring, swRequests,
  swPeopleRest, swRecruiting, swSetup, swPay, swReports, swDesk,
  swShifts, swFleetIt, swOkrOps, swProMeDocs, swRecon, swMisc };
