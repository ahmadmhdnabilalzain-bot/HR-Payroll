import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const ExpView = lazyNamed(
  () => import("./ExpView"), "ExpView");

export default defineUi({
  id: "exppolicy",
  views: () => ({ exppolicy: ExpView }),
});
