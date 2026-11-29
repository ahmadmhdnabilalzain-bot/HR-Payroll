import { defineUi } from "../kernel/ui";
import { PaySettings } from "./Settings";
import { ShortFix } from "./Short";
import s from "./flags.module.css";

export default defineUi({
  id: "hrflags",
  views: () => ({ paypolicy: PaySettings }),
  fixes: () => ({ shortfall: (f) => (
    <div className={s.form}>
      <ShortFix employeeId={f.employeeId} date={f.date} />
    </div>) }),
});
