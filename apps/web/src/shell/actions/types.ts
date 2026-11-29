import type { DemoData } from "../../demo/data/types";
import type { Section } from "../../demo/state";
import type { Action, DemoState } from "../../demo/state";
import type { Lang } from "../../i18n/types";
import type { IconName } from "../../ui/Icon";
import type { HostRequest } from "./host";
import type { Query } from "./text";

/** What an action may read and do: handed in, never imported. */
export interface ActionCtx {
  data: DemoData;
  state: DemoState;
  dispatch(a: Action): void;
  lang: Lang;
  /** Opens a page: `go("people", "emp-001")`. */
  go(section: Section, ...rest: string[]): void;
  /** Asks the shell's action host to open a panel or sheet. */
  host(r: HostRequest): void;
}

/** What a finished action leaves behind: a toast line and its undo. */
export interface Done {
  message: string;
  undo?: () => void;
}

/** One thing the palette offers for what was typed. */
export interface Offer {
  /** Stable within one action: "renew:row-12". */
  key: string;
  /** The line in the list: "Renew Ahmed Khan's residence visa". */
  title: string;
  /** What running it will do, in one plain sentence. */
  preview: string;
  icon: IconName;
  /** True: it changes records, so a confirmation comes first. */
  changesState: boolean;
  /** Higher first. */
  score: number;
  run(): Done | void;
}

/**
 * A palette action, registered by the module that owns the work.
 * `can` is the role and grant gate (it also hides the action's
 * examples); `offers` turns a query into zero or more offers.
 */
export interface ActionDef {
  id: string;
  /** Phrases that show what to type, offered when nothing fits. */
  examples: string[];
  can(ctx: ActionCtx): boolean;
  offers(ctx: ActionCtx, q: Query): Offer[];
}
