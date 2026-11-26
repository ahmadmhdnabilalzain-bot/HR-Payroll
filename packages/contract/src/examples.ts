import { CHANNEL_EXAMPLES } from "./examples-channels";
import { DOCUMENT_EXAMPLES } from "./examples-documents";
import { HR_EXAMPLES } from "./examples-hr";
import { EXPENSE_EXAMPLES } from "./examples-expenses";
import { PAY_EXAMPLES } from "./examples-pay";
import { PEOPLE_EXAMPLES } from "./examples-people";
import { TIME_EXAMPLES } from "./examples-time";
import { TALENT_EXAMPLES } from "./examples-talent";
import { REVIEW_EXAMPLES } from "./examples-talent-reviews";
import { BONUS_EXAMPLES } from "./examples-talent-bonus";
import { TRAINING_EXAMPLES } from "./examples-talent-training";
import { POLICY_EXAMPLES } from "./examples-talent-policy";
import { SURVEY_EXAMPLES } from "./examples-talent-surveys";

export {
  IBAN_SENTINEL,
  IDS as EXAMPLE_IDS,
  SALARY_SENTINEL,
} from "./examples-people";

/** One valid example per response schema, keyed by schema name. */
export const EXAMPLES: Readonly<Record<string, unknown>> = {
  ...PEOPLE_EXAMPLES,
  ...PAY_EXAMPLES,
  ...TIME_EXAMPLES,
  ...HR_EXAMPLES,
  ...EXPENSE_EXAMPLES,
  ...CHANNEL_EXAMPLES,
  ...DOCUMENT_EXAMPLES,
  ...TALENT_EXAMPLES,
  ...REVIEW_EXAMPLES,
  ...BONUS_EXAMPLES,
  ...TRAINING_EXAMPLES,
  ...POLICY_EXAMPLES,
  ...SURVEY_EXAMPLES,
};
