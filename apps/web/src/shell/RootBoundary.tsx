import { Component, useEffect, type ErrorInfo, type ReactNode } from "react";
import { markLoadCrashed, markLoadOk, resetStory } from "../demo/persist";
import { CrashPanel } from "./RouteBoundary";

/**
 * The boundary above the shell and the providers: a throw that no route
 * boundary can reach (the top bar, the store's own derived data) shows
 * the crash panel with "Reset the demo story", never a blank page. It
 * notes the crash, so the next load does not replay the kept story that
 * caused it (demo/persist.ts).
 */
interface State { failed: boolean }

export class RootBoundary extends Component<{ children: ReactNode },
  State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    markLoadCrashed();
    console.error("App error", error, info.componentStack);
  }

  override render(): ReactNode {
    return this.state.failed ? <CrashPanel onReset={() => resetStory()} />
      : this.props.children;
  }
}

/** Rendered last inside the boundary: it mounts only when the whole
 * app drew, and then the story just loaded is known good. */
export function LoadOk() {
  useEffect(() => {
    markLoadOk();
  }, []);
  return null;
}
