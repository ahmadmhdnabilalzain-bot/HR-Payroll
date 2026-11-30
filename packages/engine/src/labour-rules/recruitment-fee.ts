import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import { boolOf, labourPack } from "./common";
import { LABOUR_SOURCES } from "./sources";

export interface RecruitmentFeeFlag {
  flagged: boolean;
  message: string;
  sourceId: string;
  sourceUrl: string;
}

const SOURCE_ID = "LR_DL33_ART6_4";

/** DL 33/2021 in force: the pack's own start date. */
const LAW_IN_FORCE_FROM = "2022-02-02";

/**
 * DL 33 Art 6(4): the employer may not charge the worker recruitment
 * and employment fees and costs, directly or indirectly. Only the
 * check is here: the texts name no fee amounts and no itemised list.
 */
export function recruitmentFeeChargeFlag(
  chargedToWorker: boolean,
  onDate = LAW_IN_FORCE_FROM,
): Traced<RecruitmentFeeFlag> {
  const allowed = boolOf(labourPack(onDate),
    "recruitmentFeeChargeToWorkerAllowed");
  const flagged = chargedToWorker && !allowed.v;
  const source = LABOUR_SOURCES[SOURCE_ID]!;
  const t = new TraceBuilder();
  t.add({ id: "labour.cost-of-hire.worker-charge", label: "Fee charge " +
    "to the worker", formula: "flag when fees are charged to the worker",
    inputs: { chargedToWorker: String(chargedToWorker) },
    result: flagged ? "flag" : "no flag", rules: [allowed.rule] });
  return { value: { flagged, sourceId: SOURCE_ID, sourceUrl: source.url,
    message: flagged ? "As we read it, recruitment and employment fees " +
      "may not be charged to the worker, directly or indirectly (DL 33 " +
      "Art 6(4))." : "No charge to the worker is recorded." },
  trace: t.lines() };
}
