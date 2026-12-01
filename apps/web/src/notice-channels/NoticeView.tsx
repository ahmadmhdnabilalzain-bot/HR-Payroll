import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { SwitchedGate } from "../switched/Gate";
import { LogPage } from "./LogPage";
import { MyPage } from "./MyPage";
import { SetupPage } from "./SetupPage";

/**
 * `#/notice-channels` (a person's own), `/setup` and `/log`. The Setup
 * page holds the company switch, so it opens while the switch is off;
 * a person's own page and the log show "not on" until it is on.
 */
export function NoticeView(p: ViewProps) {
  const [a, b] = p.rest;
  if (b !== undefined) return <Outside missing />;
  if (a === "setup") return <SetupPage />;
  if (a === undefined) return <SwitchedGate feature="notice-channels">
    <MyPage /></SwitchedGate>;
  if (a === "log") return <SwitchedGate feature="notice-channels">
    <LogPage /></SwitchedGate>;
  return <Outside missing />;
}
