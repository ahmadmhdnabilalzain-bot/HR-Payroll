import { defineUi } from "../kernel/ui";
import { BenchmarksView } from "./BenchmarksView";

export default defineUi({
  id: "benchmarks",
  views: () => ({ benchmarks: BenchmarksView }),
});
