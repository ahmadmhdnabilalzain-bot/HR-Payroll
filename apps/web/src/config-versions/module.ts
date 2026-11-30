import { defineModule } from "../kernel/define";
import { AREAS as CV_AREAS } from "../nav/areas/config-versions";

declare module "../demo/state" {
  interface SectionMap { "config-versions": true }
}

export default defineModule({
  id: "config-versions",
  sections: ["config-versions"],
  areas: () => [{ group: "config-versions", areas: CV_AREAS }],
});
