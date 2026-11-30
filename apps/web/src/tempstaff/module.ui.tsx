import { defineUi } from "../kernel/ui";
import { SheetActions } from "./Sheets";
import { useTemp } from "./ctx";
import { TempView } from "./TempView";

function SheetFix(p: { id: string }) {
  const { state } = useTemp();
  const x = state.tmpSheets.find((y) => y.id === p.id);
  return x === undefined ? null : <SheetActions sheet={x} />;
}

export default defineUi({
  id: "tempstaff",
  views: () => ({ tempstaff: TempView }),
  fixes: () => ({ tempsheet: (f) => <SheetFix id={f.id} /> }),
});
