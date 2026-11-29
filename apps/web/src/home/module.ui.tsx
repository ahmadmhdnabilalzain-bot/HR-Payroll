import { defineUi } from "../kernel/ui";
import { Home } from "./Home";

export default defineUi({
  id: "home",
  views: () => ({
    home: Home,
  }),
});
