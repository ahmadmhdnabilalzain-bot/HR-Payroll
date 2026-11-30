// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { EnCatalog } from "../en";
import type { ArOf } from "../types";
import { absence } from "./absence";
import { attpay } from "./attpay";
import { billing } from "./billing";
import { dedbasis } from "./dedbasis";
import { midmonth } from "./midmonth";
import { runkey } from "./runkey";
import { selpay } from "./selpay";
import { serverparity } from "./serverparity";
import { common } from "./common";
import { errors } from "./errors";
import { exitdoc } from "./exitdoc";
import { explain } from "./explain";
import { flags } from "./flags";
import { home } from "./home";
import { inbox } from "./inbox";
import { kit } from "./kit";
import { mailmerge } from "./mailmerge";
import { learning } from "./learning";
import { me } from "./me";
import { nav } from "./nav";
import { payfx } from "./payfx";
import { payrun } from "./payrun";
import { people } from "./people";
import { postings } from "./postings";
import { reports } from "./reports";
import { resume } from "./resume";
import { rot } from "./rot";
import { resign } from "./resign";
import { ersick } from "./ersick";
import { hirecost } from "./hirecost";
import { parttime } from "./parttime";
import { controls } from "./controls";
import { labourrules } from "./labourrules";
import { shell } from "./shell";
import { timeoff } from "./timeoff";
import { tpl } from "./tpl";
import { warnings } from "./warnings";
import { welcome } from "./welcome";
import { wfh } from "./wfh";
import { devices } from "./devices";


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
import { swW2A } from "./swW2A";
import { swW2B } from "./swW2B";
import { swW2C } from "./swW2C";
import { swW2D } from "./swW2D";
import { swW2E } from "./swW2E";
import { swW2F } from "./swW2F";
import { swW2G } from "./swW2G";
import { swW3A } from "./swW3A";

export const ar: ArOf<EnCatalog> = { absence, billing, common, errors, shell,
  home, people, timeoff, explain, payrun, payfx, reports, tpl, inbox, me,
  welcome, resign, flags, exitdoc, warnings, kit, nav, rot,
  wfh, devices, attpay, resume, postings, mailmerge, learning,
  swIntelPay, swIntelPeople, swIntelOps, swIntelGov, swHiring, swRequests,
  swPeopleRest, swRecruiting, swSetup, swPay, swReports, swDesk, swShifts,
  swFleetIt, swOkrOps, swProMeDocs, swRecon, swMisc, swW2A, swW2B, swW2C,
  swW2D, swW2E, swW2F, swW2G, swW3A, midmonth, dedbasis, runkey, selpay,
  serverparity, ersick, hirecost, parttime, labourrules, controls };
