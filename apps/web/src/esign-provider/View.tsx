import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { SendPage } from "./SendPage";
import { SetupPage } from "./SetupPage";
import { StatusPage } from "./StatusPage";
import { StatusPanel } from "./StatusPanel";

/**
 * `#/esign-provider/setup`, `/send`, `/status` and `/status/<document>`.
 * The Setup page holds the switch, so it opens while the switch is off;
 * the other pages show "not on for your company" until it is on.
 */
export function EsignProviderView(p: ViewProps) {
  const [a, b] = p.rest;
  if (b !== undefined && a !== "status") return <Outside missing />;
  if (a === "setup") return <SetupPage />;
  if (a === "send") return <SendPage />;
  if (a === "status") return b === undefined ? <StatusPage /> :
    <StatusPanel docId={b} />;
  return <Outside missing />;
}
