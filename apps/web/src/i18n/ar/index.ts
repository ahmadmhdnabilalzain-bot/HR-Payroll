// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { EnCatalog } from "../en";
import type { ArOf } from "../types";
import { absence } from "./absence";
import { attpay } from "./attpay";
import { billing } from "./billing";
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
import { labourrules } from "./labourrules";
import { shell } from "./shell";
import { timeoff } from "./timeoff";
import { tpl } from "./tpl";
import { warnings } from "./warnings";
import { welcome } from "./welcome";
import { wfh } from "./wfh";
import { devices } from "./devices";

export const ar: ArOf<EnCatalog> = { absence, billing, common, errors, shell,
  home, people, timeoff, explain, payrun, payfx, reports, tpl, inbox, me,
  welcome, resign, ersick, hirecost, parttime, labourrules,
  flags, exitdoc, warnings, kit, nav, rot,
  wfh, devices, attpay, resume, postings, mailmerge, learning };
