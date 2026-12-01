import { defineUi } from "../kernel/ui";
import { FleetFix } from "./FleetFix";
import { lazyNamed } from "../kernel/lazy";

const FleetView = lazyNamed(
  () => import("./FleetView"), "FleetView");

export default defineUi({
  id: "fleet",
  views: () => ({
    fleet: FleetView,
  }),
  fixes: () => ({
    fleet: (f) => <FleetFix f={f} />,
  }),
});
