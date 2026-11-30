import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { LogPage } from "./LogPage";
import { MyPage } from "./MyPage";
import { SetupPage } from "./SetupPage";

/** `#/messaging` (a person's own notices), `/setup` and `/log`. */
export function MessagingView(p: ViewProps) {
  const [a, b] = p.rest;
  if (b !== undefined) return <Outside missing />;
  if (a === undefined) return <MyPage />;
  if (a === "setup") return <SetupPage />;
  if (a === "log") return <LogPage />;
  return <Outside missing />;
}
