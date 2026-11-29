import { defineModule } from "../kernel/define";

declare module "../demo/state" {
  interface SectionMap { intel: true }
}

/** `#/intel/...` is one section for four families (IntelRouter). */
export default defineModule({
  id: "intel",
  sections: ["intel"],
});
