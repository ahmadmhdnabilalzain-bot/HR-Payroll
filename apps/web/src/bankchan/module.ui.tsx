import { defineUi } from "../kernel/ui";
import { BankChannelRefused } from "./Refused";
import { BankChannelView } from "./BankChannelView";

export default defineUi({
  id: "bankchan",
  views: () => ({ bankchan: BankChannelView }),
  refusals: () => ({ bankchan: BankChannelRefused }),
});
