import { defineUi } from "../kernel/ui";
import { ShortFix } from "./Short";
import s from "./flags.module.css";
import { lazyNamed } from "../kernel/lazy";

const PaySettings = lazyNamed(
  () => import("./Settings"), "PaySettings");

export default defineUi({
  id: "hrflags",
  views: () => ({ paypolicy: PaySettings }),
  fixes: () => ({ shortfall: (f) => (
    <div className={s.form}>
      <ShortFix employeeId={f.employeeId} date={f.date} />
    </div>) }),
});
