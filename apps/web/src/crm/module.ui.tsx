import { defineUi } from "../kernel/ui";
import { lazyNamed } from "../kernel/lazy";

const CrmView = lazyNamed(
  () => import("./CrmView"), "CrmView");

export default defineUi({
  id: "crm",
  views: () => ({ crm: CrmView }),
});
