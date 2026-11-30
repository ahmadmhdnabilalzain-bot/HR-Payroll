import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as ASSETS_AREAS } from "./areas";
import { assetsAudit } from "./audit";
import type { AssetsSlice } from "./model";
import { ASSETS_INITIAL } from "./model";
import { ASSETS_TYPES, reduceAssets, type AssetsAction } from "./state";
import { assetsNotes, assetsTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends AssetsSlice {}
  interface ActionMap { assets: AssetsAction }
  interface SectionMap { assets: true }
}

const TYPES = Object.fromEntries(ASSETS_TYPES.map((t) => [t, true])) as
  Record<AssetsAction["type"], true>;

export default defineModule({
  id: "assets",
  title: "Fixed assets",
  sections: ["assets"],
  slices: () => [
    slice<AssetsAction>({ id: "assets",
      initial: { assets: ASSETS_INITIAL }, types: TYPES,
      reduce: reduceAssets }),
  ],
  areas: () => [{ group: "assets", areas: ASSETS_AREAS }],
  audit: () => [
    audit<AssetsAction>(TYPES, (a, c) => assetsAudit(a, c)),
  ],
  notes: () => [
    { id: "assets", place: "main",
      provide: (d, s) => assetsNotes(d, s) },
  ],
  tasks: () => [
    { id: "assets", provide: (d, s) => assetsTasks(d, s) },
  ],
});
