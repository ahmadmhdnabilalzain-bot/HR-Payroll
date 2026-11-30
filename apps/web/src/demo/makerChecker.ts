import { personOf } from "./derive";
import { useDemo } from "./state";

/**
 * Maker and checker for a new request: the viewer prepares it and the
 * General manager decides; when the GM prepares it, the HR manager
 * decides, so the two always differ (as with leave).
 */
export function useMakerChecker(): { makerId: string; checkerId: string;
  maker: string; checker: string; today: string } {
  const { data, state } = useDemo();
  const r = data.runPeople();
  const makerId = personOf(data, state.role);
  const checkerId = makerId === r.checkerId ? r.makerId : r.checkerId;
  const who = (id: string): string => {
    const e = data.employee(id);
    return `${e.name.en}, ${e.role.en}`;
  };
  return { makerId, checkerId, maker: who(makerId),
    checker: who(checkerId), today: data.payCalendar().asOf };
}
