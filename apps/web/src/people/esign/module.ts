import { defineModule, slice } from "../../kernel/define";
import {
  ESIGN_INITIAL,
  type EsignAction,
  type EsignSlice,
  reduceEsign,
} from "../../demo/esign-state";
import { AREAS as ESIGN_AREAS } from "../../nav/areas/esign";

declare module "../../demo/state" {
  interface DemoState extends EsignSlice {}
  interface ActionMap { esign: EsignAction }
}

export default defineModule({
  id: "people-esign",
  slices: () => [
    slice<EsignAction>({ id: "esign", initial: ESIGN_INITIAL,
      types: {
        "esign": true,
      },
      reduce: reduceEsign }),
  ],
  areas: () => [{ group: "esign", areas: ESIGN_AREAS }],
});
