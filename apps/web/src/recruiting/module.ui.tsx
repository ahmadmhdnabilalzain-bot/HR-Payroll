import { defineUi } from "../kernel/ui";
import { RecPanel } from "./panels/RecPanel";

export default defineUi({
  id: "recruiting",
  fixes: () => ({
    rec: (f) => <RecPanel item={f.item} id={f.id} />,
  }),
});
