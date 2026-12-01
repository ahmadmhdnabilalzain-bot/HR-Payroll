import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const StockView = lazyNamed(
  () => import("./StockView"), "StockView");

export default defineUi({
  id: "stock",
  views: () => ({ stock: StockView }),
});
