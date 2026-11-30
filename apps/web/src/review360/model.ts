/**
 * 360 feedback and the nine-box: the shared vocabulary (types and
 * constants), pure. Where to look: state.ts holds the event log and
 * its reducer, view.ts works the pictures out of seed plus log,
 * aggregate.ts does the anonymous maths, ninebox.ts the grid.
 */

/** Who a rater is to the person being reviewed. */
export type RaterGroup = "manager" | "peer" | "report" | "other";

/** The groups whose answers are pooled and anonymous. */
export const POOLED: readonly RaterGroup[] = ["peer", "report", "other"];

export const GROUPS: readonly RaterGroup[] = ["manager", "peer",
  "report", "other"];

/** The short questionnaire: five competencies, each 1 to 5 and a line. */
export const COMPETENCIES = ["communication", "teamwork", "ownership",
  "quality", "support"] as const;
export type Competency = (typeof COMPETENCIES)[number];

export const SCALE: readonly number[] = [1, 2, 3, 4, 5];

/** The smallest group size a cycle may ask for. */
export const MIN_FLOOR = 3;

export type Scores = Partial<Record<Competency, number>>;
export type Comments = Partial<Record<Competency, string>>;

/** A rater on one subject: chosen, or only suggested so far. */
export interface Rater {
  raterId: string;
  group: RaterGroup;
  /** Suggested by the subject and not yet confirmed by manager or HR. */
  confirmed: boolean;
  suggestedBy: string | null;
}

export interface Answer {
  raterId: string;
  scores: Scores;
  comments: Comments;
  on: string;
}

export interface SubjectView {
  cycleId: string;
  subjectId: string;
  /** The manager asked for and named in the feedback, if any. */
  managerId: string | null;
  raters: Rater[];
  answers: Answer[];
  released: boolean;
}

export interface CycleView360 {
  id: string;
  name: string;
  /** The appraisal cycle this one feeds. */
  appraisalCycleId: string;
  minRaters: number;
  state: "open" | "closed";
  openedOn: string;
  subjects: SubjectView[];
  made: boolean;
}

/** Nine-box axes: 1 low, 2 medium, 3 high. */
export type Level = 1 | 2 | 3;
export const LEVELS: readonly Level[] = [1, 2, 3];

export interface Placement {
  personId: string;
  perf: Level;
  pot: Level;
  by: string;
  on: string;
  reason: string;
  /** Placed or moved after the grid was signed off. */
  afterSignOff: boolean;
}

export interface GridView {
  cycleId: string;
  /** Where each person stands now. */
  placements: Placement[];
  /** Every placement, oldest first (the grid's own history). */
  history: Placement[];
  signed: { by: string; on: string } | null;
}

export const isLevel = (n: number): n is Level => n === 1 || n === 2 ||
  n === 3;
