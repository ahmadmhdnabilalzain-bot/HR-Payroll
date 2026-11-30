import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { auditFor } from "../audit/hr-audit";
import type { ReqCtx } from "../http/context";
import type { WarningSettingsPut } from "@payroll/contract";
import {
  createWarningCase,
  getWarningCase,
  listWarningCases,
  listWarningSuggestions,
} from "../warnings/cases";
import {
  decideDayJustification,
  listDayJustifications,
  submitDayJustification,
} from "../warnings/justifications";
import {
  loadWarningSettings,
  saveWarningSettings,
} from "../warnings/settings";
import {
  answerWarningGrievance,
  editWarningLetter,
  fileWarningGrievance,
  issueWarningCase,
  recordWarningStatement,
  revokeWarningCase,
  setWarningSanction,
} from "../warnings/steps";

const getSettings = (ctx: ReqCtx) =>
  loadWarningSettings(ctx.tx, ctx.tenant!.companyId);

/** HR saves a numbered version; the audit line holds names only. */
async function putSettings(ctx: ReqCtx<WarningSettingsPut>) {
  const r = await saveWarningSettings(ctx.tx, ctx.tenant!.companyId,
    ctx.user!.id, ctx.deps.now().toISOString(), ctx.body);
  const changed = [...(r.rulesChanged ? ["rules"] : []),
    ...(r.capChanged ? ["deductionCap"] : [])];
  await auditFor(ctx, "warning-settings", "warning.settings-saved",
    ctx.tenant!.companyId, { settingsVersion: r.settings.version,
      changed });
  return r.settings;
}

export function registerWarningRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getWarningSettings", getSettings);
  register(app, deps, "putWarningSettings", putSettings);
  register(app, deps, "listWarningSuggestions", listWarningSuggestions);
  register(app, deps, "listWarningCases", listWarningCases);
  register(app, deps, "createWarningCase", createWarningCase);
  register(app, deps, "getWarningCase", getWarningCase);
  register(app, deps, "recordWarningStatement", recordWarningStatement);
  register(app, deps, "editWarningLetter", editWarningLetter);
  register(app, deps, "setWarningSanction", setWarningSanction);
  register(app, deps, "issueWarningCase", issueWarningCase);
  register(app, deps, "fileWarningGrievance", fileWarningGrievance);
  register(app, deps, "answerWarningGrievance", answerWarningGrievance);
  register(app, deps, "revokeWarningCase", revokeWarningCase);
  register(app, deps, "listDayJustifications", listDayJustifications);
  register(app, deps, "submitDayJustification", submitDayJustification);
  register(app, deps, "decideDayJustification", decideDayJustification);
}
