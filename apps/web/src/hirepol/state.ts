import { clean } from "../payrun/flow/state";
import { seatOfSession } from "../payrun/flow/model";
import {
  checkOf,
  chainOfExtras,
  isChainId,
  needsFinance,
  type HireExtras,
  whyNotTemplate,
  type CustomTemplate,
  type HirePol,
  type HirePolSlice,
  type PolLog,
  type TemplateEdit,
} from "./model";

/**
 * The reducer for the client's hiring settings and Finance's check of
 * a request. A refusal returns the state as it was, so no audit line
 * is written for it. Settings are the General Manager's; the templates
 * are HR's; the check is the Finance seat's, and only while the
 * client's chain has a Finance step.
 */
export type HirePolAction =
  | { type: "hp-chain"; chain: string; by: string; on: string }
  | { type: "hp-nationality"; show: boolean; by: string; on: string }
  | { type: "hp-tpl-save"; id: string; edit: TemplateEdit; by: string;
    on: string }
  | { type: "hp-tpl-reset"; id: string; by: string; on: string }
  | { type: "hp-tpl-add"; title: string; baseJobKey: string;
    edit: TemplateEdit; roles: readonly string[]; by: string; on: string }
  | { type: "hp-tpl-remove"; id: string; by: string; on: string }
  | { type: "hp-check"; requestId: string; rev: number; by: string;
    on: string }
  | { type: "hp-check-undo"; requestId: string; by: string };

export const HIREPOL_ACTIONS = ["hp-chain", "hp-nationality",
  "hp-tpl-save", "hp-tpl-reset", "hp-tpl-add", "hp-tpl-remove",
  "hp-check", "hp-check-undo"] as const;

type Host = HirePolSlice & { role: string; readOnly: boolean;
  seatGrants: readonly string[];
  hiringNew: readonly { id: string; extras?: HireExtras }[] };

const lines = (xs: readonly string[]): string[] => xs.map((x) =>
  clean(x, 200)).filter((x) => x !== "").slice(0, 20);

const tidy = (e: TemplateEdit): TemplateEdit => ({
  description: clean(e.description, 4000), yearsMin: e.yearsMin,
  mustHave: lines(e.mustHave), niceToHave: lines(e.niceToHave) });

function put<S extends Host>(s: S, p: Partial<HirePol>,
  log?: Omit<PolLog, "seq">): S {
  const h = s.hirePol;
  return { ...s, hirePol: { ...h, ...p, ...(log === undefined ? {}
    : { log: [...h.log, { ...log, seq: h.seq }], seq: h.seq + 1 }) } };
}

export function reduceHirePol<S extends Host>(s: S, a: HirePolAction): S {
  const h = s.hirePol;
  const seat = seatOfSession(s);
  switch (a.type) {
    case "hp-chain":
      if (seat !== "gm" || !isChainId(a.chain) || a.chain === h.chain) {
        return s;
      }
      return put(s, { chain: a.chain }, { what: "chain", by: a.by,
        on: a.on });
    case "hp-nationality":
      if (seat !== "gm" || a.show === h.showNationality) return s;
      return put(s, { showNationality: a.show }, { what: "nationality",
        by: a.by, on: a.on });
    case "hp-tpl-save": {
      if (seat !== "hr") return s;
      const edit = tidy(a.edit);
      if (whyNotTemplate(edit, []) !== null) return s;
      if (h.custom.some((c) => c.id === a.id)) {
        return put(s, { custom: h.custom.map((c) => c.id === a.id
          ? { ...c, ...edit } : c) }, { what: "template", by: a.by,
        on: a.on });
      }
      if (!/^(role|starter):/.test(a.id)) return s;
      return put(s, { edits: { ...h.edits, [a.id]: edit } },
        { what: "template", by: a.by, on: a.on });
    }
    case "hp-tpl-reset": {
      if (seat !== "hr" || h.edits[a.id] === undefined) return s;
      const { [a.id]: _gone, ...rest } = h.edits;
      return put(s, { edits: rest }, { what: "template-reset", by: a.by,
        on: a.on });
    }
    case "hp-tpl-add": {
      const edit = tidy(a.edit);
      const title = clean(a.title, 60);
      const roles = a.roles.map((jobKey) => ({ jobKey }));
      if (seat !== "hr" || whyNotTemplate({ ...edit, title,
        baseJobKey: a.baseJobKey }, roles) !== null) return s;
      const c: CustomTemplate = { ...edit, id: `custom:${h.seq}`, title,
        baseJobKey: a.baseJobKey };
      return put(s, { custom: [...h.custom, c] }, { what: "template-added",
        by: a.by, on: a.on });
    }
    case "hp-tpl-remove":
      if (seat !== "hr" || !h.custom.some((c) => c.id === a.id)) return s;
      return put(s, { custom: h.custom.filter((c) => c.id !== a.id) },
        { what: "template-removed", by: a.by, on: a.on });
    case "hp-check": {
      // The chain is the one the request was raised under, not the
      // client's setting now.
      const raised = s.hiringNew.find((x) => x.id === a.requestId);
      if (seat !== "finance" || raised === undefined ||
        !needsFinance(chainOfExtras(raised.extras ?? null)) ||
        !Number.isInteger(a.rev) ||
        checkOf(h.checks, a.requestId, a.rev) !== undefined) return s;
      return put(s, { checks: { ...h.checks,
        [a.requestId]: { by: a.by, on: a.on, rev: a.rev } } });
    }
    case "hp-check-undo": {
      const mine = h.checks[a.requestId];
      if (mine === undefined || mine.by !== a.by) return s;
      const { [a.requestId]: _gone, ...rest } = h.checks;
      return put(s, { checks: rest });
    }
  }
}
