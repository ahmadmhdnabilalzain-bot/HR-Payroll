import { defineUi } from "../kernel/ui";
import { DataImportView } from "./DataImportView";

export default defineUi({
  id: "dataimport",
  views: () => ({ dimport: DataImportView }),
});
