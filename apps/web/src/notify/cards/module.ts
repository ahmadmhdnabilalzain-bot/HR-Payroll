import { defineModule, slice } from "../../kernel/define";
import { AREAS } from "../../nav/areas/notify-cards";
import { cardsAudit } from "./audit";
import { CARDS_INITIAL, reduceCards, type CardsAction,
  type CardsSlice } from "./state";

declare module "../../demo/state" {
  interface DemoState extends CardsSlice {}
  interface ActionMap { notifyCards: CardsAction }
  interface SectionMap { "notify-cards": true }
}

/** PLT-012: decisions announced in Teams or Slack as cards whose
 * buttons open the app; the demo webhook posts nothing. */
export default defineModule({
  id: "notify-cards",
  sections: ["notify-cards"],
  slices: () => [
    slice<CardsAction>({ id: "notify-cards", initial: CARDS_INITIAL,
      types: { "ncards-setting": true, "ncards-test": true,
        "ncards-decision": true, "ncards-settle": true },
      reduce: reduceCards }),
  ],
  areas: () => [{ group: "notify-cards", areas: AREAS }],
  audit: () => [cardsAudit()],
});
