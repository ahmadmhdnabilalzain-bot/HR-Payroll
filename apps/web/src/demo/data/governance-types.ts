import type {
  BinderDoc,
  BinderInput,
  FraudFacts,
  FraudFinding,
  FraudSettings,
  LatencyGrid,
  LatencyRecord,
  WorkerClearance,
} from "@payroll/demo-data";

export type {
  BinderDoc,
  BinderInput,
  BinderSection,
  ChangeNote,
  SiteClearance,
  DiffPart,
  Effective,
  FraudFinding,
  FraudOutcome,
  FraudSettings,
  FraudTier,
  GovModule,
  GovModuleId,
  GovSector,
  GovSetting,
  LatencyCell,
  LatencyGrid,
  LatencyKind,
  LatencyRecord,
  LatencyRole,
  LawSource,
  PaperCheck,
  PolicyHit,
  RouteCtx,
  RouteSample,
  RouteStep,
  RouteVerdict,
  Site,
  StepChannel,
  StepKind,
  StepSettings,
  TenantKind,
  WorkerClearance,
} from "@payroll/demo-data";

/** What the governance screens read from the company (governance.ts). */
export interface GovernanceData {
  facts(): FraudFacts;
  findings(s: FraudSettings): FraudFinding[];
  /** The account on the roster, for the step-up rule. Never shown. */
  currentIban(employeeId: string): string | null;
  board(siteId: string, onDate: string, warnDays: number)
    : WorkerClearance[];
  binder(input: BinderInput, compiledOn: string): BinderDoc;
  latency(): LatencyRecord[];
  grid(by: "dept" | "role", minGroup: number): LatencyGrid;
}
