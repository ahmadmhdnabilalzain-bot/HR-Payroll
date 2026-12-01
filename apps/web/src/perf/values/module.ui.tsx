import { defineUi } from "../../kernel/ui";
import { ValuesView } from "./ValuesView";

export default defineUi({
  id: "perf-values",
  views: () => ({ "perf-values": ValuesView }),
});
