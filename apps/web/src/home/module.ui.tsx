import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const Home = lazyNamed(
  () => import("./Home"), "Home");

export default defineUi({
  id: "home",
  views: () => ({
    home: Home,
  }),
});
