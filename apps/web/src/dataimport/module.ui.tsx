import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const DataImportView = lazyNamed(
  () => import("./DataImportView"), "DataImportView");

export default defineUi({
  id: "dataimport",
  views: () => ({ dimport: DataImportView }),
});
