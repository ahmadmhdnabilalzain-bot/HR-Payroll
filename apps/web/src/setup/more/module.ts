import { defineModule, slice } from "../../kernel/define";
import {
  CONNECT_INITIAL,
  type ConnectAction,
  type ConnectSlice,
  reduceConnect,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends ConnectSlice {}
  interface ActionMap { connect: ConnectAction }
}

export default defineModule({
  id: "setup-more",
  slices: () => [
    slice<ConnectAction>({ id: "connect", initial: CONNECT_INITIAL,
      types: {
        "connect-edit": true, "connect-undo": true,
      },
      reduce: reduceConnect }),
  ],
});
