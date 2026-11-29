import { defineModule } from "../kernel/define";
import { CORE_AREAS } from "./areas/core";
import { AREAS as SWEEP_PAY_AREAS } from "./areas/sweep-pay";
import { AREAS as SWEEP_PEOPLE_AREAS } from "./areas/sweep-people";

export default defineModule({
  id: "nav",
  areas: () => [
    { group: "core", areas: CORE_AREAS },
    { group: "sweep-pay", areas: SWEEP_PAY_AREAS },
    { group: "sweep-people", areas: SWEEP_PEOPLE_AREAS },
  ],
});
