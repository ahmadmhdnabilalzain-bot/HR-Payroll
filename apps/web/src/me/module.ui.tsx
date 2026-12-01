import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const Me = lazyNamed(
  () => import("./Me"), "Me");

export default defineUi({
  id: "me",
  views: () => ({
    me: Me,
  }),
});
