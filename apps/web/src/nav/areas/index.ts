import type { Area } from "../types";
import { CORE_AREAS } from "./core";
import { AREAS as APPRAISALS } from "./appraisals";
import { AREAS as ASK } from "./ask";
import { AREAS as AUDIT_ROOM } from "./audit-room";
import { AREAS as CHECKS } from "./checks";
import { AREAS as COST } from "./cost";
import { AREAS as ERP } from "./erp";
import { AREAS as EXIT_FILES } from "./exit-files";
import { AREAS as HIRING } from "./hiring";
import { AREAS as HOME_ME } from "./home-me";
import { AREAS as PAY } from "./pay";
import { AREAS as PAYROLL_EXTRAS } from "./payroll-extras";
import { AREAS as PAY_VARIABLE } from "./pay-variable";
import { AREAS as PEOPLE_MOVES } from "./people-moves";
import { AREAS as PEOPLE_PAPERS } from "./people-papers";
import { AREAS as PEOPLE_SAFETY } from "./people-safety";
import { AREAS as PEOPLE_TALENT } from "./people-talent";
import { AREAS as PEOPLE_TEAM } from "./people-team";
import { AREAS as PEOPLE_ORG } from "./people-org";
import { AREAS as PRIVACY } from "./privacy";
import { AREAS as PLANNING } from "./planning";
import { AREAS as REPORTS } from "./reports";
import { AREAS as REQUESTS } from "./requests";
import { AREAS as RULE_CHANGE } from "./rule-change";
import { AREAS as SANDBOX } from "./sandbox";
import { AREAS as SETUP_ACCESS } from "./setup-access";
import { AREAS as SETUP_RULES } from "./setup-rules";
import { AREAS as SETUP_STRUCTURE } from "./setup-structure";
import { AREAS as SWEEP_PAY } from "./sweep-pay";
import { AREAS as SWEEP_PEOPLE } from "./sweep-people";
import { AREAS as TIME } from "./time";
import { AREAS as OPERATIONS } from "./operations";
import { AREAS as VERIFY } from "./verify";
import { AREAS as TIME_FINISH } from "./time-finish";
import { AREAS as ESIGN } from "./esign";
import { AREAS as POLICIES } from "./policies";
import { AREAS as ASKS } from "./asks";
import { AREAS as MESSAGES } from "./messages";
import { AREAS as EXPIRY } from "./expiry";
import { AREAS as RECON } from "./recon";
import { AREAS as IT } from "./it";
import { AREAS as PRO } from "./pro";
import { AREAS as SHIFTS } from "./shifts";
import { AREAS as DOCS } from "./docs";
import { AREAS as FLEET } from "./fleet";
import { AREAS as RECRUITING } from "./recruiting";
import { AREAS as DOCREAD } from "./docread";
import { AREAS as OKR } from "./okr";
import { AREAS as CLOCK } from "./clock";
import { AREAS as INTEL_WORKFORCE } from "./intel-workforce";
import { AREAS as INTEL } from "./intel";
import { AREAS as INTEL_PEOPLE } from "./intel-people";
import { AREAS as INTEL_OPS } from "./intel-ops";
import { AREAS as INTEL_PAY } from "./intel-pay";

/**
 * Every area, from a fixed list of files: WP1's core plus one file per
 * area package (WP2 to WP10). A package edits only its own file.
 */
export const ALL_AREAS: readonly Area[] = [
  ...CORE_AREAS,
  ...PEOPLE_TEAM,
  ...PEOPLE_ORG,
  ...PEOPLE_MOVES,
  ...PEOPLE_PAPERS,
  ...PEOPLE_TALENT,
  ...PEOPLE_SAFETY,
  ...OPERATIONS,
  ...TIME,
  ...PAY,
  ...PAYROLL_EXTRAS,
  ...PAY_VARIABLE,
  ...REPORTS,
  ...ASK,
  ...COST,
  ...SETUP_RULES,
  ...SETUP_ACCESS,
  ...SETUP_STRUCTURE,
  ...PRIVACY,
  ...SWEEP_PAY,
  ...HOME_ME,
  ...REQUESTS,
  ...EXIT_FILES,
  ...PLANNING,
  ...SWEEP_PEOPLE,
  ...ERP,
  ...VERIFY,
  ...ESIGN,
  ...POLICIES,
  ...MESSAGES,
  ...RULE_CHANGE,
  ...SANDBOX,
  ...AUDIT_ROOM,
  ...TIME_FINISH,
  ...CHECKS,
  ...HIRING,
  ...ASKS,
  ...EXPIRY,
  ...RECON,
  ...IT,
  ...PRO,
  ...APPRAISALS,
  ...SHIFTS,
  ...DOCS,
  ...FLEET,
  ...RECRUITING,
  ...OKR,
  ...DOCREAD,
  ...CLOCK,
  ...INTEL_WORKFORCE,
  ...INTEL,
  ...INTEL_PEOPLE,
  ...INTEL_OPS,
  ...INTEL_PAY,
];
