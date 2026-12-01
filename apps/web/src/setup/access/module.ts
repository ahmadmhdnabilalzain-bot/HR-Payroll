import { defineModule, slice } from "../../kernel/define";
import {
  ACCESS_INITIAL,
  type AccessAction,
  type AccessSlice,
  reduceAccess,
} from "./state";
import { AREAS as SETUP_ACCESS_AREAS } from "../../nav/areas/setup-access";

declare module "../../demo/state" {
  interface DemoState extends AccessSlice {}
  interface ActionMap { access: AccessAction }
}

export default defineModule({
  id: "setup-access",
  slices: () => [
    slice<AccessAction>({ id: "access", initial: ACCESS_INITIAL,
      types: {
        "access-keep": true, "access-signoff": true, "access-unkeep": true,
        "access-unsign": true, "hook-resend": true, "hook-unresend": true,
        "hook-replay": true, "hook-add": true, "hook-secret-shown": true,
        "key-restore": true, "key-revoke": true,
      },
      reduce: reduceAccess }),
  ],
  areas: () => [{ group: "setup-access", areas: SETUP_ACCESS_AREAS }],
});
