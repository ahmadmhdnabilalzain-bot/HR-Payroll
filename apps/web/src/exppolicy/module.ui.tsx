import { defineUi } from "../kernel/ui";
import { ExpView } from "./ExpView";

export default defineUi({
  id: "exppolicy",
  views: () => ({ exppolicy: ExpView }),
});
