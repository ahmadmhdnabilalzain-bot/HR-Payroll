import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const MyDocView = lazyNamed(
  () => import("./MyDoc"), "MyDocView");

export default defineUi({
  id: "exitdocs",
  views: () => ({ exitdoc: MyDocView }),
});
