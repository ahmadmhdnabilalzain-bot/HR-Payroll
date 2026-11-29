import { defineModule } from "../kernel/define";

declare module "../demo/state" {
  interface SectionMap { home: true }
}

export default defineModule({
  id: "home",
  sections: ["home"],
});
