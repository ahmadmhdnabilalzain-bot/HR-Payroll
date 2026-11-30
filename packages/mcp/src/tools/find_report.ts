import { TOOL_POLICY } from "../contract";
import { ANNOTATIONS, done, noExtras, reqString, type ToolDef }
  from "./types";

const words = (s: string): string[] => s.toLowerCase()
  .split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1);

/**
 * Keyword scoring (documented, deterministic): for each query word,
 * +3 if it is a word of the English label, +3 if the Arabic label
 * contains it, +2 if it is a segment of the report id, +1 if it is one
 * of the report's keywords. Reports with score 0 are left out; ties
 * keep the catalogue's order. At most 5 are returned.
 */
export const findReport: ToolDef = {
  descriptor: { name: "find_report",
    description: TOOL_POLICY.find_report.reads +
      " Returns the best matches for the words given.",
    inputSchema: { type: "object", additionalProperties: false,
      required: ["query"], properties: { query: { type: "string",
        minLength: 1, maxLength: 200,
        description: "What the report is about, in a few words." } } },
    annotations: ANNOTATIONS },
  run(args, { ctx, backend }) {
    noExtras(args, ["query"]);
    const q = reqString(args, "query", 200);
    const qw = words(q);
    const rows = backend.reports().filter((r) => r.roles.includes(ctx.seat))
      .map((r, i) => {
        const label = words(r.label.en);
        const idw = words(r.id);
        const kw = words((r.keywords ?? []).join(" "));
        let score = 0;
        for (const w of qw) {
          if (label.includes(w)) score += 3;
          if (r.label.ar.includes(w)) score += 3;
          if (idw.includes(w)) score += 2;
          if (kw.includes(w)) score += 1;
        }
        return { r, score, i };
      }).filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.i - b.i).slice(0, 5);
    return done(rows.length === 0 ? "No report matches those words."
      : `${rows.length} ${rows.length === 1 ? "report matches" :
        "reports match"}.`, { reports: rows.map((x) => ({ id: x.r.id,
      label: x.r.label.en, labelAr: x.r.label.ar, route: x.r.route,
      score: x.score })) });
  },
};
