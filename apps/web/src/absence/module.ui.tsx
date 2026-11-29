import { useDemo } from "../demo/state";
import { defineUi } from "../kernel/ui";
import { Absences } from "./Absences";
import { Resolve } from "./Resolve";
import s from "./absence.module.css";

function AbsenceFix(p: { employeeId: string; date: string }) {
  const { state } = useDemo();
  if (state.role !== "hr" && state.role !== "gm") return null;
  return (
    <div className={s.fixPanel}>
      <Resolve employeeId={p.employeeId} date={p.date} />
    </div>
  );
}

export default defineUi({
  id: "absence",
  views: () => ({ absence: Absences }),
  fixes: () => ({ absence: (f) => <AbsenceFix employeeId={f.employeeId}
    date={f.date} /> }),
});
