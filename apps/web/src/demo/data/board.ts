import {
  attendanceOn,
  labourCards,
  nextMoment,
  peopleMoments,
  shiftsOn,
  type DemoCompany,
} from "@payroll/demo-data";
import type { BoardData } from "./board-types";

/** The Home board's figures. Imported only by adapter.ts. */
export function adaptBoard(c: DemoCompany): BoardData {
  return {
    today: () => attendanceOn(c),
    shifts: () => shiftsOn(c),
    labourCards: () => labourCards(c),
    moments: () => peopleMoments(c),
    nextAnniversary: () => nextMoment(c, "anniversary"),
  };
}
