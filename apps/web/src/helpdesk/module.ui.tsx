import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const HelpdeskView = lazyNamed(
  () => import("./HelpdeskView"), "HelpdeskView");

export default defineUi({
  id: "helpdesk",
  views: () => ({ helpdesk: HelpdeskView }),
});
