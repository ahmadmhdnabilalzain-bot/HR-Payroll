import { defineUi } from "../kernel/ui";
import { PtermsView } from "./PtermsView";

export default defineUi({
  id: "peopleterms",
  views: () => ({ pterms: PtermsView }),
});
