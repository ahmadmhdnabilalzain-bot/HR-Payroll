import { defineUi } from "../kernel/ui";
import { AccountantView } from "./AccountantView";

export default defineUi({
  id: "accountant",
  views: () => ({ accountant: AccountantView }),
});
