import { defineUi } from "../kernel/ui";
import { ContractsView } from "./ContractsView";

export default defineUi({
  id: "contracts",
  views: () => ({ contracts: ContractsView }),
});
