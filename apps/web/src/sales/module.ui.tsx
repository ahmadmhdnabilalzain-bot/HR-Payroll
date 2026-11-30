import { defineUi } from "../kernel/ui";
import { SalesView } from "./SalesView";

export default defineUi({
  id: "sales",
  views: () => ({ sales: SalesView }),
});
