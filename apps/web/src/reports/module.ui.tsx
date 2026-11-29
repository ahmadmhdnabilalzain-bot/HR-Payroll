import { defineUi } from "../kernel/ui";
import { Reports } from "./Reports";

export default defineUi({
  id: "reports",
  views: () => ({
    reports: Reports,
  }),
});
