import { defineUi } from "../kernel/ui";
import { StockView } from "./StockView";

export default defineUi({
  id: "stock",
  views: () => ({ stock: StockView }),
});
