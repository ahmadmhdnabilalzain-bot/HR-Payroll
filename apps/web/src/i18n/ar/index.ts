// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { EnCatalog } from "../en";
import type { ArOf } from "../types";
import { absence } from "./absence";
import { attpay } from "./attpay";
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
import { me } from "./me";
import { nav } from "./nav";
import { payfx } from "./payfx";
import { payrun } from "./payrun";
import { people } from "./people";
import { reports } from "./reports";
import { resume } from "./resume";
import { resign } from "./resign";
import { shell } from "./shell";
import { timeoff } from "./timeoff";
import { tpl } from "./tpl";
import { warnings } from "./warnings";
import { welcome } from "./welcome";

export const ar: ArOf<EnCatalog> = { absence, common, errors, shell, home,
  people, timeoff, explain, payrun, payfx, reports, tpl, inbox, me, welcome,
  resign, flags, exitdoc, warnings, kit, nav,
  attpay, resume, midmonth, dedbasis, runkey, selpay, serverparity };
