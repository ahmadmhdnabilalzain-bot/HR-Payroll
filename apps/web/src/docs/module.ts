import { audit, defineModule, slice } from "../kernel/define";
import {
  DOCS_INITIAL,
  type DocAction,
  type DocsSlice,
  reduceDocs,
} from "./docs-state";
import { AREAS as DOCS_AREAS } from "../nav/areas/docs";
import { docAudit } from "../demo/docs-audit";

declare module "../demo/state" {
  interface DemoState extends DocsSlice {}
  interface ActionMap { docs: DocAction }
  interface SectionMap { doc: true }
}

export default defineModule({
  id: "docs",
  sections: ["doc"],
  slices: () => [
    slice<DocAction>({ id: "docs", initial: DOCS_INITIAL,
      types: {
        "doc": true,
      },
      reduce: (s, a) => reduceDocs(s, a.op) }),
  ],
  areas: () => [{ group: "docs", areas: DOCS_AREAS }],
  audit: () => [
    audit<DocAction>({
      "doc": true,
    }, (a, c) =>
      docAudit(a.op, c.s, c.d, c.make, c.who)),
  ],
});
