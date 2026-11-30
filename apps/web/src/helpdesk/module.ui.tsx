import { defineUi } from "../kernel/ui";
import { HelpdeskView } from "./HelpdeskView";

export default defineUi({
  id: "helpdesk",
  views: () => ({ helpdesk: HelpdeskView }),
});
