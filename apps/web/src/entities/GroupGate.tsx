import { PageHead } from "../ui/templates";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { accessOf } from "./access";
import s from "./overview.module.css";
import { useWords } from "./words";

/** Waits for Group view to be on and for a seat that may look. */
export function GroupGate(p: { children: ReactNode }) {
  const { state } = useDemo();
  const say = useWords();
  if (!accessOf(state).see) {
    return (
      <section className={s.frame}>
        <PageHead title={say("denied")} />
      </section>
    );
  }
  if (!state.entities.groupView) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={say("off.title")} />
        <p>{say("off.text")}</p>
        <a href={hrefOf("entities", "setup")}>{say("off.turnOn")}</a>
      </section>
    );
  }
  return <>{p.children}</>;
}
