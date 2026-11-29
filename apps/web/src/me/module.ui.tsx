import { defineUi } from "../kernel/ui";
import { Me } from "./Me";

export default defineUi({
  id: "me",
  views: () => ({
    me: Me,
  }),
});
