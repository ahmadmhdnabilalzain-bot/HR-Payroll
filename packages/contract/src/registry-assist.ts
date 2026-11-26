import type { z } from "zod";
import * as findings from "./import-findings";
import * as imports from "./imports";
import * as parallel from "./parallel-run";
import * as intranet from "./intranet";
import * as chat from "./chat";

/** Plan 17's named schemas (OpenAPI components and EXAMPLES keys). */
const NAMES: [Record<string, unknown>, string[]][] = [
  [imports, ["ImportField", "ImportUpload", "MappingUpdate",
    "ImportCounts", "ImportBatch", "ImportBatchList"]],
  [findings, ["ImportFinding", "ImportPlanRow", "ImportDryRun",
    "ImportFindingsCsv", "CommitRequest", "RollbackRequest",
    "RollbackBlocker", "ImportReportRow", "ImportReport"]],
  [parallel, ["RuleRef", "CompareLine", "EmployeeComparison",
    "ParallelRunCreate", "ParallelMeasured", "ParallelRunSummary",
    "ParallelRun", "ParallelRunList", "ParallelRunCsv"]],
  [intranet, ["NewsCreate", "NewsUpdate", "NewsPost", "NewsPostList",
    "PageCreate", "PageUpdate", "IntranetPage", "IntranetPageList",
    "PageVersionSummary", "PageVersionList", "DirectoryPrefs",
    "DirectoryEntry", "DirectoryList", "Celebration", "CelebrationList",
    "IntranetSettings", "IntranetSettingsUpdate"]],
  [chat, ["ChannelCreate", "ChannelUpdate", "ChatChannel",
    "ChatChannelList", "DmOpen", "MembersAdd", "ChatFileRef",
    "MessageCreate", "MessageEdit", "ChatMessage", "ChatMessageList",
    "ChatEvent", "ChatSync", "ChatStreamText", "ReportCreate",
    "HideRequest", "ModerationItem", "ModerationList", "ChatSettings",
    "ChatSettingsUpdate"]],
];

export const ASSIST_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.flatMap(([mod, names]) => names.map((n) => {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  })));
