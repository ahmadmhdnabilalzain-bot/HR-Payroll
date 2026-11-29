import { defineUi } from "../kernel/ui";
import { FleetView } from "./FleetView";
import { FleetFix } from "./FleetFix";

export default defineUi({
  id: "fleet",
  views: () => ({
    fleet: FleetView,
  }),
  fixes: () => ({
    fleet: (f) => <FleetFix f={f} />,
  }),
});
