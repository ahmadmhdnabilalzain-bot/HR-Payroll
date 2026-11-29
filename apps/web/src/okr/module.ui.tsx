import { defineUi } from "../kernel/ui";
import { OkrView } from "./OkrView";
import { OkrFix } from "./ItemFix";

export default defineUi({
  id: "okr",
  views: () => ({
    okr: OkrView,
  }),
  fixes: () => ({
    okr: (f) => <OkrFix krId={f.krId} />,
  }),
});
