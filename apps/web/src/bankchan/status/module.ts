import { defineModule } from "../../kernel/define";

/**
 * Direct bank payment status (the "Payment status" tab of the Bank
 * channel page). A module of its own so the tab and its page are off
 * until the company turns the module on: `sectors: []` means no sector
 * switches it on by default. The company's own "Direct bank payment"
 * setting (bankchan state `direct`) stays off too. Every bank send goes
 * through the Demo connector; no real bank is called.
 */
export default defineModule({
  id: "bank-status",
  title: "Direct bank payment status",
  sectors: [],
});
