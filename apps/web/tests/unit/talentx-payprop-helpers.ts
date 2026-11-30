import { proposalCsv } from "../../src/talentx/payprop/csv";
import type { Row } from "../../src/talentx/payprop/source";

export const csvFor = (rows: readonly Row[], masked: boolean): string =>
  proposalCsv(rows, masked);
