import { defineUi } from "../kernel/ui";
import { HirePolView } from "./HirePolView";

export default defineUi({
  id: "hirepol",
  views: () => ({ hirepol: HirePolView }),
});
