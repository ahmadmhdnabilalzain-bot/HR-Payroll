import { defineModule, slice } from "../../kernel/define";
import {
  SANDBOX_INITIAL,
  type SandboxAction,
  type SandboxSlice,
  reduceSandbox,
} from "../../demo/sandbox-state";
import { AREAS as SANDBOX_AREAS } from "../../nav/areas/sandbox";

declare module "../../demo/state" {
  interface DemoState extends SandboxSlice {}
  interface ActionMap { sandbox: SandboxAction }
}

export default defineModule({
  id: "pay-sandbox",
  slices: () => [
    slice<SandboxAction>({ id: "sandbox", initial: SANDBOX_INITIAL,
      types: {
        "sandbox-discard": true, "sandbox-pick": true,
        "sandbox-restore": true, "sandbox-save": true,
        "sandbox-unsave": true,
      },
      reduce: reduceSandbox }),
  ],
  areas: () => [{ group: "sandbox", areas: SANDBOX_AREAS }],
});
