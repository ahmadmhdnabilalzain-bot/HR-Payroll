import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { buttonClass } from "../ui/Button";
import { PageFrame } from "../ui/PageFrame";
import { accessOf } from "./access";
import { useWords } from "./words";

/** Waits for Group view to be on and for a seat that may look. The
 * two stop screens sit in the shared page frame (gutter, column and
 * title height), with no state word: nothing here has a state. */
export function GroupGate(p: { children: ReactNode }) {
  const { state } = useDemo();
  const say = useWords();
  if (!accessOf(state).see) {
    return <PageFrame title={say("denied")}><></></PageFrame>;
  }
  if (!state.entities.groupView) {
    return (
      <PageFrame title={say("off.title")}>
        <p>{say("off.text")}</p>
        <p><a className={buttonClass("secondary")}
          href={hrefOf("entities", "setup")}>{say("off.turnOn")}</a></p>
      </PageFrame>
    );
  }
  return <>{p.children}</>;
}
