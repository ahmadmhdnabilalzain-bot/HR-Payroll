import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const PtermsView = lazyNamed(
  () => import("./PtermsView"), "PtermsView");

export default defineUi({
  id: "peopleterms",
  views: () => ({ pterms: PtermsView }),
});
