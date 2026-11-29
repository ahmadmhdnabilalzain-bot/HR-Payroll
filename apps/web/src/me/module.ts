import { defineModule } from "../kernel/define";
import { AREAS as HOME_ME_AREAS } from "../nav/areas/home-me";

declare module "../demo/state" {
  interface SectionMap { me: true }
}

export default defineModule({
  id: "me",
  sections: ["me"],
  areas: () => [{ group: "home-me", areas: HOME_ME_AREAS }],
});
