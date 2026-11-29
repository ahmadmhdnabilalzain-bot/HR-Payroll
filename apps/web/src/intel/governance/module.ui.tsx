import { defineUi } from "../../kernel/ui";
import { IntelFix } from "./ItemFix";

export default defineUi({
  id: "intel-governance",
  fixes: () => ({ intel: (f) => <IntelFix id={f.ref} /> }),
});
