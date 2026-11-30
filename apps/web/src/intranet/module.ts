import { defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { intranetAudit } from "./audit";
import {
  INTRANET_INITIAL,
  reduceIntranet,
  type IntranetAction,
  type IntranetSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends IntranetSlice {}
  interface ActionMap { intranet: IntranetAction }
  interface SectionMap { intranet: true }
}

/**
 * Company news, intranet pages and the people directory (COM-012),
 * beside Messages and announcements (which it links to, not edits).
 * It owns the section `#/intranet` and no item kind.
 */
export default defineModule({
  id: "intranet",
  title: "Company news and intranet",
  sections: ["intranet"],
  slices: () => [
    slice<IntranetAction>({ id: "intranet", initial: INTRANET_INITIAL,
      types: { "net-news-save": true, "net-news-publish": true,
        "net-news-unpublish": true, "net-news-read": true,
        "net-page-save": true, "net-page-restore": true,
        "net-phone": true },
      reduce: reduceIntranet }),
  ],
  areas: () => [{ group: "intranet", areas: AREAS }],
  audit: () => [intranetAudit()],
});
