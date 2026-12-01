import { defineUi } from "../kernel/ui";
import { ReaderView } from "./ReaderView";

export default defineUi({
  id: "readersync",
  views: () => ({
    readers: ReaderView,
  }),
});
