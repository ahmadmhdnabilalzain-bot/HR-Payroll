import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS } from "../../nav/areas/notify-email";
import { notifyEmailAudit } from "./audit";
import {
  NOTIFY_EMAIL_INITIAL,
  reduceNotifyEmail,
  type NotifyEmailAction,
  type NotifyEmailSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends NotifyEmailSlice {}
  interface ActionMap { notifyEmail: NotifyEmailAction }
  interface SectionMap { "notify-email": true }
}

const TYPES = {
  "notify-email-setting": true, "notify-email-pref": true,
  "notify-email-test": true, "notify-email-batch": true,
  "notify-email-settle": true,
} as const;

export default defineModule({
  id: "notify-email",
  sections: ["notify-email"],
  slices: () => [
    slice<NotifyEmailAction>({ id: "notify-email",
      initial: NOTIFY_EMAIL_INITIAL, types: TYPES,
      reduce: reduceNotifyEmail }),
  ],
  areas: () => [{ group: "notify-email", areas: AREAS }],
  audit: () => [
    audit<NotifyEmailAction>(TYPES, (a, c) =>
      notifyEmailAudit(a, c.make, c.who)),
  ],
});
