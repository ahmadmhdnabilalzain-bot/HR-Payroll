import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { hireplusOn } from "../hireplus/mirror";
import { mayRecruit, rightsFor } from "../recruiting/access";
import type { CandView } from "../recruiting/log";

/**
 * Who sees and changes candidate tags. The switch must be on (the
 * store's `hireOn.tags` and the mirror the reducer reads). Only HR
 * adds or removes a tag. HR, the General manager and a manager reach the
 * screen (`mayRecruit`); each sees only the candidates they may open
 * (`rightsFor`). Employees and IT see no tags at all.
 */
export const tagsOn = (s: Pick<DemoState, "hireOn">): boolean =>
  s.hireOn.tags && hireplusOn("tags");

export const mayOpenTags = (role: DemoState["role"]): boolean =>
  mayRecruit(role);

export interface TagRights {
  /** May see this candidate's tags. */
  see: boolean;
  /** May add or remove this candidate's tags. */
  edit: boolean;
}

export function tagRights(d: DemoData, s: DemoState, c: CandView)
  : TagRights {
  const r = rightsFor(d, s, c);
  return { see: r.open, edit: r.open && s.role === "hr" && r.edit };
}
