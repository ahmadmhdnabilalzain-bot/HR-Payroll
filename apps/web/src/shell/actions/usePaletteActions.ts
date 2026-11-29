import { useCallback, useMemo } from "react";
import { navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { useToast } from "../../ui/Toast";
import type { Command } from "../commands";
import { CORE_ACTIONS } from "./core";
import { requestHost } from "./host";
import { nearest, offersFor, registerAction } from "./registry";
import type { ActionCtx, Offer } from "./types";

let ready = false;

/** The core actions, registered once; modules add their own later. */
export function registerCoreActions(): void {
  if (ready) return;
  ready = true;
  CORE_ACTIONS.forEach(registerAction);
}

export interface PaletteActions {
  /** The action offers for the query, as palette rows. */
  commands: Command[];
  /** Phrases to try when nothing at all fits the query. */
  suggest(query: string): string[];
}

/**
 * What the palette needs of the actions: rows for what was typed (each
 * with the sentence saying what it will do), and, when nothing fits,
 * the nearest example phrases. A row that changes records asks for a
 * confirmation first (ActionHost); one that only opens a page runs.
 */
export function usePaletteActions(query: string, onDone?: () => void)
  : PaletteActions {
  registerCoreActions();
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const ctx = useMemo<ActionCtx>(() => ({ data, state, dispatch, lang,
    go: navigate, host: requestHost }), [data, state, dispatch, lang]);
  const offers = useMemo(() => offersFor(ctx, query), [ctx, query]);
  const finish = useCallback((o: Offer): void => {
    const out = o.run();
    if (out !== undefined) toast.show(out.message, out.undo);
    onDone?.();
  }, [toast, onDone]);
  const commands = useMemo<Command[]>(() => offers.map((o) => ({
    id: `act:${o.key}`, group: "actions", label: o.title, hint: "",
    detail: o.preview, icon: o.icon, keywords: "",
    run: () => {
      if (o.changesState) requestHost({ kind: "confirm", offer: o });
      else finish(o);
    } })), [offers, finish]);
  const suggest = useCallback((q: string) => q.trim() === "" ? []
    : nearest(ctx, q), [ctx]);
  return { commands, suggest };
}
