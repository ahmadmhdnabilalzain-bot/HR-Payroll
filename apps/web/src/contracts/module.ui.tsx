import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const ContractsView = lazyNamed(
  () => import("./ContractsView"), "ContractsView");

export default defineUi({
  id: "contracts",
  views: () => ({ contracts: ContractsView }),
});
