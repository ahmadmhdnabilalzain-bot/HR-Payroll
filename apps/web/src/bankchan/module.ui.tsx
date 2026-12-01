import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const BankChannelView = lazyNamed(
  () => import("./BankChannelView"), "BankChannelView");

export default defineUi({
  id: "bankchan",
  views: () => ({ bankchan: BankChannelView }),
});
