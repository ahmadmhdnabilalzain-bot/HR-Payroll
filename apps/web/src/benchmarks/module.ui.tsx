import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const BenchmarksView = lazyNamed(
  () => import("./BenchmarksView"), "BenchmarksView");

export default defineUi({
  id: "benchmarks",
  views: () => ({ benchmarks: BenchmarksView }),
});
