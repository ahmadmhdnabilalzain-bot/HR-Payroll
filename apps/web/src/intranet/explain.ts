import { count, type Explanation } from "../components/explain/types";
import type { Say } from "./words";

/** The explanation behind the read count of one news item. */
export function receiptExplain(say: Say, id: string, of: number,
  read: number): Explanation {
  return { id: `intranet:receipt:${id}`, title: say("exReceiptsTitle"),
    subject: id, summary: say("exReceiptsSummary"),
    result: { label: say("exReceiptsTitle"),
      value: count(read, say("readBy", { read, of })) },
    inputs: [
      { label: say("exReach"), value: count(of, String(of)),
        from: say("exFromAudience") },
      { label: say("exOpened"), value: count(read, String(read)),
        from: say("exFromReads") }],
    rules: [{ text: say("exRule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [], notComputed: [say("exNotCounted")],
    scope: say("explainScope") };
}

/** The explanation behind the directory's people count. */
export function directoryExplain(say: Say, shown: number, all: number)
  : Explanation {
  return { id: "intranet:directory", title: say("exDirTitle"),
    subject: say("dirTitle"), summary: say("exDirSummary"),
    result: { label: say("exDirTitle"),
      value: count(shown, say("dirCount", { n: shown })) },
    inputs: [{ label: say("exDirAll"), value: count(all, String(all)),
      from: say("exDirFrom") }],
    rules: [{ text: say("exDirRule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [], notComputed: [say("exDirNot")],
    scope: say("explainScope") };
}
