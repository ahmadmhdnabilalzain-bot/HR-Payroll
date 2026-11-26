import { describe, expect, it } from "vitest";
import {
  ASSIST_ROUTES,
  IMPORT_FIELDS,
  IMPORT_LIMITS_NOTE,
  ROUTE_GROUPS,
  ROUTES,
} from "../src/index";

/** Every Plan 17 route id, in task order (each task appends). */
const ASSIST_ROUTE_IDS = [
  "createImport", "listImports", "getImport", "putImportMapping",
  "validateImport", "downloadImportFindings", "commitImport",
  "rollbackImport", "discardImport", "getImportReport",
  "createParallelRun", "listParallelRuns", "getParallelRun",
  "downloadParallelRun",
  "listNews", "getNews", "createNews", "updateNews", "publishNews",
  "withdrawNews", "listPages", "getPage", "createPage", "updatePage",
  "listPageVersions", "listDirectory", "getMyDirectoryPrefs",
  "putMyDirectoryPrefs", "listCelebrations", "getIntranetSettings",
  "putIntranetSettings",
  "listChannels", "createChannel", "getChannel", "updateChannel",
  "joinChannel", "leaveChannel", "addChannelMembers",
  "removeChannelMember", "openDm", "listMessages", "postMessage",
  "editMessage", "deleteMessage", "reportMessage", "hideMessage",
  "listModeration", "dismissReport", "downloadChatFile", "chatSync",
  "chatStream", "getChatSettings", "putChatSettings",
];

describe("ASSIST_ROUTES", () => {
  it("holds exactly the Plan 17 ids in task order", () => {
    expect(ASSIST_ROUTES.map((r) => r.id)).toEqual(ASSIST_ROUTE_IDS);
  });
  it("is one route group by identity; every entry is in ROUTES", () => {
    expect(ROUTE_GROUPS.filter((g) => g === ASSIST_ROUTES).length)
      .toBe(1);
    for (const r of ASSIST_ROUTES) expect(ROUTES).toContain(r);
    expect(ROUTES).toEqual(ROUTE_GROUPS.flat());
  });
  it("no (method, path) pair repeats and no route is DELETE", () => {
    const keys = ROUTES.map((r) => `${r.method} ${r.path}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(ROUTES.filter((r) => (r.method as string) === "DELETE"))
      .toEqual([]);
  });
});

describe("IMPORT_FIELDS", () => {
  const SEALED = ["money", "iban", "personId", "emiratesId", "routing"];
  it("every kind has a required field", () => {
    for (const [kind, fields] of Object.entries(IMPORT_FIELDS)) {
      expect(fields.some((f) => f.required), kind).toBe(true);
    }
  });
  it("money, IBAN, ids and routing are sensitive", () => {
    for (const fields of Object.values(IMPORT_FIELDS)) {
      for (const f of fields.filter((x) => SEALED.includes(x.type))) {
        expect(f.sensitive, f.key).toBe(true);
      }
    }
  });
  it("limits are labelled product defaults", () => {
    expect(IMPORT_LIMITS_NOTE).toBe("Product defaults, not law.");
  });
});
