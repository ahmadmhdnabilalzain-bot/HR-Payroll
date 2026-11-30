import { defineModule } from "../kernel/define";
import type { Adapter } from "./adapter";

/**
 * The wiring module (task 27, LEDGER 24dn): the real adapters between
 * CRM, sales, stock, purchase and payables. It owns no state, no area
 * and no route. Every `*.adapter.ts` beside this file is found with
 * one glob and installs its ports when the registry builds; its effects
 * join the registry. Delete a module and its adapter files together
 * (docs/specs/module-wiring-map.md); nothing else names them.
 */
const FILES = import.meta.glob<{ adapter?: Adapter }>("./*.adapter.ts",
  { eager: true });

export const ADAPTERS: readonly Adapter[] = Object.entries(FILES)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, m]) => {
    if (m.adapter === undefined) throw new Error(`${path} exports no adapter`);
    return m.adapter;
  });

export default defineModule({
  id: "wiring",
  title: "Module wiring",
  install: () => { for (const a of ADAPTERS) a.install(); },
  effects: () => ADAPTERS.flatMap((a) => a.effects),
});
