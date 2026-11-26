import { Appraisal, AppraisalCycle } from "./appraisals";
import { CalibrateRequest, Calibration, FinalRatingSet } from "./calibration";
import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/** Plan 10 Task 5: calibration and closing a cycle. */
export const TALENT_CALIBRATION_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "startCalibration", method: "POST",
    path: "/v1/appraisal-cycles/{id}/calibrate", ...one,
    body: CalibrateRequest, response: AppraisalCycle }),
  ten(PAYROLL, { id: "getCalibration", method: "GET",
    path: "/v1/appraisal-cycles/{id}/calibration", ...one,
    response: Calibration }),
  ten(PAYROLL, { id: "setFinalRating", method: "PUT",
    path: "/v1/appraisals/{id}/final-rating", ...one,
    body: FinalRatingSet, response: Appraisal }),
  ten(OWNER, { id: "closeAppraisalCycle", method: "POST",
    path: "/v1/appraisal-cycles/{id}/close", ...one,
    response: AppraisalCycle }),
];
