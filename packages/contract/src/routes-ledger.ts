import {
  AnchorResult,
  CloseRequestCreate,
  CloseRequestView,
  EntityQuery,
  ExceptionListQuery,
  IntegrityReport,
  JournalDraftCreate,
  JournalDraftView,
  JournalListQuery,
  JournalRead,
  JournalReadList,
  PeriodReadList,
  PostedJournalResult,
  PostingExceptionList,
  PostingRunResult,
  PostingWorkerCreate,
  PostingWorkerView,
  RepostCreate,
  RepostResult,
  RuleProposalCreate,
  RuleVersionList,
  RuleVersionParams,
} from "./ledger-posting";
import { IdParams, NoContent } from "./primitives";
import { LEDGER_EXPENSE_ROUTES } from "./routes-ledger-expense";
import { LEDGER_REPORT_ROUTES } from "./routes-ledger-reports";
import { ALL_ROLES, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/**
 * Finance slice A1b: journals, periods, integrity, the posting
 * command, rules. Every role may call; a finance grant on the named
 * entity decides (spec 3.11), so a member with no grant gets
 * GRANT_REQUIRED. Deciding a close or a journal uses the approval
 * spine (`/v1/approvals/{id}/approve`), where the step-up is enforced.
 */
export const LEDGER_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listJournals", method: "GET",
    path: "/v1/ledger/journals", query: JournalListQuery,
    response: JournalReadList }),
  ten(ALL_ROLES, { id: "getJournal", method: "GET",
    path: "/v1/ledger/journals/{id}", ...one, query: EntityQuery,
    response: JournalRead }),
  ten(ALL_ROLES, { id: "createJournalDraft", method: "POST",
    path: "/v1/ledger/journal-drafts", body: JournalDraftCreate,
    response: JournalDraftView, status: 201 }),
  ten(ALL_ROLES, { id: "postJournalDraft", method: "POST",
    path: "/v1/ledger/journal-drafts/{id}/post", ...one,
    response: PostedJournalResult, mfa: true, recentMfa: true }),
  ten(ALL_ROLES, { id: "listPeriods", method: "GET",
    path: "/v1/ledger/periods", query: EntityQuery,
    response: PeriodReadList }),
  ten(ALL_ROLES, { id: "requestPeriodClose", method: "POST",
    path: "/v1/ledger/period-close-requests", body: CloseRequestCreate,
    response: CloseRequestView, status: 201 }),
  ten(ALL_ROLES, { id: "getLedgerIntegrity", method: "GET",
    path: "/v1/ledger/integrity", query: EntityQuery,
    response: IntegrityReport }),
  ten(ALL_ROLES, { id: "anchorLedgerHead", method: "POST",
    path: "/v1/ledger/anchor", query: EntityQuery,
    response: AnchorResult }),
  ten(ALL_ROLES, { id: "runPosting", method: "POST",
    path: "/v1/ledger/posting/run", query: EntityQuery,
    response: PostingRunResult }),
  ten(ALL_ROLES, { id: "repostPostingSource", method: "POST",
    path: "/v1/ledger/posting/repost", body: RepostCreate,
    response: RepostResult, status: 201, mfa: true, recentMfa: true }),
  ten(ALL_ROLES, { id: "listPostingExceptions", method: "GET",
    path: "/v1/ledger/posting/exceptions", query: ExceptionListQuery,
    response: PostingExceptionList }),
  ten(ALL_ROLES, { id: "pinPostingWorker", method: "POST",
    path: "/v1/ledger/posting-worker", body: PostingWorkerCreate,
    query: EntityQuery, response: PostingWorkerView, status: 201,
    mfa: true, recentMfa: true }),
  ten(ALL_ROLES, { id: "listPostingRules", method: "GET",
    path: "/v1/ledger/rules", query: EntityQuery,
    response: RuleVersionList }),
  ten(ALL_ROLES, { id: "proposePostingRule", method: "POST",
    path: "/v1/ledger/rules", body: RuleProposalCreate,
    response: NoContent, status: 204 }),
  ten(ALL_ROLES, { id: "signOffPostingRule", method: "POST",
    path: "/v1/ledger/rules/{ruleId}/{version}/sign-off",
    params: RuleVersionParams, query: EntityQuery, response: NoContent,
    status: 204, mfa: true, recentMfa: true }),
  ...LEDGER_REPORT_ROUTES,
  ...LEDGER_EXPENSE_ROUTES,
];
