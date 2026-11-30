import { TOOL_POLICY } from "../contract";
import { project, visiblePeople } from "../policy";
import { ANNOTATIONS, ArgError, done, noExtras, reqString,
  type ToolDef } from "./types";

const MAX_LIMIT = 25;
const DEFAULT_LIMIT = 10;

/** Every word of the query must appear in name (English or Arabic),
 * department or job: simple, deterministic, case-insensitive. */
export const searchPeople: ToolDef = {
  descriptor: { name: "search_people",
    description: `Find people in the directory by name (English or ` +
      `Arabic), department or job. ${TOOL_POLICY.search_people.reads}`,
    inputSchema: { type: "object", additionalProperties: false,
      required: ["query"], properties: {
        query: { type: "string", minLength: 1, maxLength: 100,
          description: "Words to look for in name, department or job." },
        limit: { type: "integer", minimum: 1, maximum: MAX_LIMIT,
          description: `Most rows to return (default ${DEFAULT_LIMIT}).` },
      } },
    annotations: ANNOTATIONS },
  run(args, { ctx, backend }) {
    noExtras(args, ["query", "limit"]);
    const query = reqString(args, "query", 100).toLowerCase();
    const l = args["limit"];
    if (l !== undefined && (typeof l !== "number" || !Number.isInteger(l) ||
      l < 1 || l > MAX_LIMIT)) {
      throw new ArgError(`"limit" must be a whole number from 1 to ` +
        `${MAX_LIMIT}.`);
    }
    const limit = typeof l === "number" ? l : DEFAULT_LIMIT;
    const words = query.split(/\s+/).filter((w) => w !== "");
    const hits = visiblePeople(ctx, backend.people()).filter((p) => {
      const hay = [p.name.en, p.name.ar ?? "", p.department, p.job]
        .join(" ").toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    const rows = hits.slice(0, limit).map((p) => project(p, ctx));
    return done(`${hits.length} ${hits.length === 1 ? "person" : "people"} ` +
      `found${hits.length > rows.length ? `, showing ${rows.length}` : ""}.`,
    { total: hits.length, people: rows });
  },
};
