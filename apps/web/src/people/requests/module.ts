import { defineModule, slice } from "../../kernel/define";
import {
  REQUESTS_INITIAL,
  type RequestsAction,
  type RequestsSlice,
  reduceRequests,
} from "../../demo/requests-state";
import { requestNotes } from "./session";
import { AREAS as REQUESTS_AREAS } from "../../nav/areas/requests";

declare module "../../demo/state" {
  interface DemoState extends RequestsSlice {}
  interface ActionMap { requests: RequestsAction }
}

export default defineModule({
  id: "people-requests",
  slices: () => [
    slice<RequestsAction>({ id: "requests", initial: REQUESTS_INITIAL,
      types: {
        "appr-reset": true, "appr-reset-undo": true, "appr-split": true,
        "appr-split-undo": true, "req-chain-step": true,
        "req-chain-undo": true, "req-new": true, "req-new-undo": true,
        "req-reply": true, "req-reply-undo": true, "req-step": true,
        "req-decline": true, "req-undo": true, "req-withdraw": true,
      },
      reduce: reduceRequests }),
  ],
  areas: () => [{ group: "requests", areas: REQUESTS_AREAS }],
  notes: () => [
    { id: "people-requests", place: "main",
      provide: (d, s) => requestNotes(d, s) },
  ],
});
