import { defineModule } from "../kernel/define";

declare module "../demo/state" {
  interface SectionMap { setup: true }
}

export default defineModule({
  id: "setup",
  sections: ["setup"],
});
