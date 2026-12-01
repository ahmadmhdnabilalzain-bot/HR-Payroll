import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const AccountantView = lazyNamed(
  () => import("./AccountantView"), "AccountantView");

export default defineUi({
  id: "accountant",
  views: () => ({ accountant: AccountantView }),
});
