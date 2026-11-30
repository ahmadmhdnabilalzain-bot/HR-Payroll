import type { ReturnedLine } from "@payroll/demo-data/run-seed";
import type {
  BankStatement,
  ExpectedItem,
  LearnedRule,
  LineClass,
  Proposal,
  ReconException,
  ReconInput,
  ReconPeriod,
  ReconResult,
  ReconRow,
  Resolution,
  ResolutionKind,
  StatementFile,
  StatementLine,
} from "@payroll/demo-data";

/**
 * Bank reconciliation as the screens read it (built in recon.ts, which
 * only adapter.ts imports). The package's shapes are re-exported as
 * types so screens never import the package.
 */
export type {
  BankStatement,
  ReturnedLine,
  ExpectedItem,
  LearnedRule,
  LineClass,
  Proposal,
  ReconException,
  ReconPeriod,
  ReconResult,
  ReconRow,
  Resolution,
  ResolutionKind,
  StatementFile,
  StatementLine,
};

export type ReconRun = Omit<ReconInput, "expected" | "statement">;

export interface ReconData {
  periods: readonly ReconPeriod[];
  label(p: ReconPeriod): string;
  files(): StatementFile[];
  statement(p: ReconPeriod): BankStatement;
  expected(p: ReconPeriod): ExpectedItem[];
  /** The sample list of lines the bank gave back (run-seed.ts). */
  returned(p: ReconPeriod): ReturnedLine[];
  /** Matches one period; `run` holds the choices made so far. */
  reconcile(p: ReconPeriod, run: ReconRun): ReconResult;
  canSignOff(r: ReconResult): boolean;
  classWord: Record<LineClass, string>;
  resolutionWord: Record<ResolutionKind, string>;
  toleranceRules: readonly string[];
  maskIban(iban: string): string;
  /** "AED 5.00", for sentences (mask it with useMaskText). */
  text(fils: bigint): string;
  note: string;
}
