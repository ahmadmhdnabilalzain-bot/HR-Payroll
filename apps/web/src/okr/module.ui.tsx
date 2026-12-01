import { defineUi } from "../kernel/ui";
import { OkrFix } from "./ItemFix";
import { lazyNamed } from "../kernel/lazy";

const OkrView = lazyNamed(
  () => import("./OkrView"), "OkrView");

export default defineUi({
  id: "okr",
  views: () => ({
    okr: OkrView,
  }),
  fixes: () => ({
    okr: (f) => <OkrFix krId={f.krId} />,
  }),
});
