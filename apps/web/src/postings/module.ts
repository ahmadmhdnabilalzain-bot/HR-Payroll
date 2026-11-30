import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as POSTING_AREAS } from "../nav/areas/postings";
import { postAudit } from "./audit";
import {
  POST_INITIAL,
  type PostAction,
  type PostSlice,
  reducePost,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends PostSlice {}
  interface ActionMap { postings: PostAction }
  interface SectionMap { careers: true }
}

export default defineModule({
  id: "postings",
  sections: ["careers"],
  slices: () => [
    slice<PostAction>({ id: "postings", initial: POST_INITIAL,
      types: { "postings": true }, reduce: reducePost }),
  ],
  areas: () => [{ group: "postings", areas: POSTING_AREAS }],
  audit: () => [
    audit<PostAction>({ "postings": true }, (a, c) =>
      postAudit(a, c.s, c.d, c.make, c.who)),
  ],
});
