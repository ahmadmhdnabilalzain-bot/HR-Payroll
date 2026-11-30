import { defineUi } from "../kernel/ui";
import { BankChannelView } from "./BankChannelView";

export default defineUi({
  id: "bankchan",
  views: () => ({ bankchan: BankChannelView }),
});
