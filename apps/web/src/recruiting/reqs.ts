import type { RequestStatus } from "../demo/data/hiring-types";
import type { HiringRequisition } from "../demo/data/moves-types";
import type { Chain } from "../demo/data/signing-types";
import type { DemoData } from "../demo/data/types";
import type { JobPost } from "../demo/recruiting-state";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { POST_WORDS, postLines } from "../hirepol/model";
import { requestsNow, type RequestNow } from "../people/hiring/model";

/**
 * Requisitions: the open positions the hiring requests made. One per
 * signed-off request (open, on hold or filled), keyed by the position's
 * requisition id when the data has one, else by the request's own id.
 * The request, the budget and the signing chain stay where they are
 * (people/hiring); this adds the job post and the pipeline on top.
 */

export interface ReqView {
  key: string;
  request: RequestNow;
  requisition: HiringRequisition | null;
  jobKey: string;
  title: string;
  departmentId: string;
  departmentText: string;
  place: string;
  grade: number;
  headcount: number;
  status: Extract<RequestStatus, "open" | "on-hold" | "filled">;
  hiringManagerId: string;
  hiringManagerName: string;
  startIso: string;
  signedOffIso: string | null;
  budgetId: string | null;
  justification: string;
}

const OPEN: readonly RequestStatus[] = ["open", "on-hold", "filled"];

export function reqViews(d: DemoData, s: DemoState): ReqView[] {
  const reqs = d.moves.requisitions();
  return requestsNow(d, s).filter((r) => OPEN.includes(r.status))
    .map((r): ReqView => {
      const requisition = reqs.find((x) => x.id === r.requisitionId)
        ?? null;
      return { key: requisition?.id ?? r.id, request: r, requisition,
        jobKey: r.jobKey, title: r.title, departmentId: r.departmentId,
        departmentText: r.departmentText,
        place: requisition?.locationText ?? r.locationText,
        grade: r.grade, headcount: r.headcount,
        status: r.status as ReqView["status"],
        hiringManagerId: r.hiringManagerId,
        hiringManagerName: r.hiringManagerName, startIso: r.startIso,
        signedOffIso: r.signedOffIso, budgetId: r.budgetId,
        justification: r.reason === "replacement"
          ? `Replaces ${r.replacesName ?? "a leaver"}.`
          : requisition?.note ?? "A new position." };
    });
}

export const reqByKey = (d: DemoData, s: DemoState, key: string)
  : ReqView | null => reqViews(d, s).find((r) => r.key === key) ?? null;

/** The hiring request's own signing chain (HR, then the GM). */
export const chainOfReq = (d: DemoData, r: ReqView): Chain =>
  d.signing.chain("hiring", r.request.raisedById);

/**
 * The job post built from the role profile and the request: the
 * years asked, and the nationality only when the client's setting
 * says so, join the "what you need" lines (24cf). The package never
 * does.
 */
export function defaultPost(d: DemoData, r: ReqView,
  s?: Pick<DemoState, "hirePol">): JobPost {
  const prof = d.grades.role(r.jobKey);
  const more = postLines(r.request.extras, s?.hirePol.showNationality ===
    true, POST_WORDS);
  return { title: r.title, summary: prof?.purpose ?? "",
    duties: prof === null ? [] : [...prof.responsibilities],
    mustHave: [...more, ...r.request.mustHave],
    niceToHave: [...r.request.niceToHave],
    closing: d.hiring.addDays(d.hiring.asOf, 21), place: r.place };
}

export const reqHref = (key: string): string =>
  hrefOf("people", "recruiting", "requisitions", key);
