import { defineUi } from "../kernel/ui";
import { ShiftFix } from "./ShiftFix";

export default defineUi({
  id: "shifts",
  fixes: () => ({
    shift: (f) => <ShiftFix item={f.item} id={f.id} />,
  }),
});
