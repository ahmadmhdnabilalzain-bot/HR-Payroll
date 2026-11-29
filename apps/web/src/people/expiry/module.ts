import { audit, defineModule, slice } from "../../kernel/define";
import {
  EXPIRY_INITIAL,
  type ExpiryAction,
  type ExpirySlice,
  reduceExpiry,
} from "../../demo/expiry-state";
import { AREAS as EXPIRY_AREAS } from "../../nav/areas/expiry";
import { renewalNotes, renewalTasks } from "./session";
import { expiryAudit } from "../../demo/expiry-audit";

declare module "../../demo/state" {
  interface DemoState extends ExpirySlice {}
  interface ActionMap { expiry: ExpiryAction }
}

export default defineModule({
  id: "people-expiry",
  slices: () => [
    slice<ExpiryAction>({ id: "expiry", initial: EXPIRY_INITIAL,
      types: {
        "expiry-renew": true, "expiry-unrenew": true,
        "expiry-unupload": true, "expiry-upload": true, "gov-assign": true,
        "gov-comment": true, "gov-reply": true, "gov-status": true,
        "gov-uncomment": true, "gov-unreply": true,
      },
      reduce: reduceExpiry }),
  ],
  areas: () => [{ group: "expiry", areas: EXPIRY_AREAS }],
  notes: () => [
    { id: "people-expiry", place: "main",
      provide: (d, s) => renewalNotes(d, s) },
  ],
  tasks: () => [
    { id: "people-expiry", provide: (d, s) => renewalTasks(d, s) },
  ],
  audit: () => [
    audit<ExpiryAction>({
      "expiry-renew": true, "expiry-unrenew": true, "expiry-unupload": true,
      "expiry-upload": true, "gov-assign": true, "gov-comment": true,
      "gov-reply": true, "gov-status": true, "gov-uncomment": true,
      "gov-unreply": true,
    }, (a, c) =>
      expiryAudit(a, c.s, c.d, c.make, c.who)),
  ],
});
