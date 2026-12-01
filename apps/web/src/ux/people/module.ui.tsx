import { defineUi } from "../../kernel/ui";
import { lazyNamed } from "../../kernel/lazy";

const PeopleUxView = lazyNamed(
  () => import("./PeopleUxView"), "PeopleUxView");

export default defineUi({
  id: "uxpeople",
  views: () => ({ uxpeople: PeopleUxView }),
});
