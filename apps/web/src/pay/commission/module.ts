import { defineModule } from "../../kernel/define";
import { COMMISSION_AREAS } from "../../nav/areas/pay-variable";

/**
 * Sales commission for staff (the relationship managers' monthly
 * statements, signed off by the General manager). A module of its own so
 * a company without such a plan does not see it: on by default for the
 * first sector only, hidden for the others (a pack can switch it on).
 * Its state and its screens stay with pay-variable, so a hidden module
 * keeps its data; this module owns the area, which is what the flag
 * hides.
 */
export default defineModule({
  id: "sales-commission",
  title: "Sales commission",
  sectors: ["bank"],
  areas: () => [{ group: "pay-commission", areas: COMMISSION_AREAS }],
});
