import { audit, defineModule, slice } from "../kernel/define";
import { videoAudit } from "./audit";
import {
  VIDEO_INITIAL,
  reduceVideo,
  type VideoAction,
  type VideoSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends VideoSlice {}
  interface ActionMap { videomeet: VideoAction }
}

const TYPES = { videomeet: true } as const;

/** The video-meeting steps of the hiring extras. No area of its own: its
 * links and reminders sit on the interview screens, and show only while
 * the feature's switch (hireOn.video) is on. */
export default defineModule({
  id: "videomeet",
  title: "Video interview links",
  slices: () => [
    slice<VideoAction>({ id: "videomeet", initial: VIDEO_INITIAL,
      types: TYPES, reduce: reduceVideo }),
  ],
  audit: () => [audit<VideoAction>(TYPES, (a, c) => videoAudit(a, c))],
});
