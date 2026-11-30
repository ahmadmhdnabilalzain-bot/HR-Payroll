import type { PdfDoc } from "../pdf/types";
import type { Lang } from "../i18n/types";
import type { Params } from "./params";

/** STUB: the analysis agent replaces this file. The one entry point the
 * saved-views page uses to make a PDF of a view. */
export interface DeepFacts { source: string; owner: string; demo: boolean;
  lang: Lang }
export function analysisDoc(_tab: string, _params: Params,
  _rows: { web: never[]; soc: never[] }, _f: DeepFacts): PdfDoc {
  throw new Error("stub");
}
