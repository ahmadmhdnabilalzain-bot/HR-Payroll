import { defineModule } from "../kernel/define";

declare module "../demo/state" {
  interface SectionMap { "pay-run": true }
}

export default defineModule({
  id: "payrun",
  sections: ["pay-run"],
});
