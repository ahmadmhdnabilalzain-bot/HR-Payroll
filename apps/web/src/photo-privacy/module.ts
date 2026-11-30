import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as PHOTO_AREAS } from "../nav/areas/photo-privacy";
import { photoAudit } from "./audit";
import {
  PHOTO_INITIAL,
  type PhotoAction,
  type PhotoSlice,
  reducePhoto,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends PhotoSlice {}
  interface ActionMap { photo: PhotoAction }
  interface SectionMap { "photo-privacy": true }
}

/**
 * Photo privacy (SEC-014): a picture is stripped of its location and
 * camera data in the browser before it is stored. The stripping itself
 * is always on (strip.ts, used where files are picked); this module
 * owns the page where a person tries it on their own device and the
 * count log of those tries. Nothing is stored or sent.
 */
export default defineModule({
  id: "photo-privacy",
  sections: ["photo-privacy"],
  slices: () => [
    slice<PhotoAction>({ id: "photo", initial: PHOTO_INITIAL,
      types: { "photo-stripped": true }, reduce: reducePhoto }),
  ],
  areas: () => [{ group: "photo-privacy", areas: PHOTO_AREAS }],
  audit: () => [audit<PhotoAction>({ "photo-stripped": true },
    (a, c) => photoAudit(a, c))],
});
