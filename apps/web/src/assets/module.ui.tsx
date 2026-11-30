import { defineUi } from "../kernel/ui";
import { AssetsView } from "./AssetsView";

export default defineUi({
  id: "assets",
  views: () => ({ assets: AssetsView }),
});
