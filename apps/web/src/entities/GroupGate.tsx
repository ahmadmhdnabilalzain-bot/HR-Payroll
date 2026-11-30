import { PageHead } from "../ui/templates";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { accessOf } from "./access";
import { useWords } from "./words";
import t from "../ui/templates/templates.module.css";
import o from "./overview.module.css";

/** Waits for Group view to be on and for a seat that may look. */
export function GroupGate(p: { children: ReactNode }) {
  const { state } = useDemo();
  const say = useWords();
  if (!accessOf(state).see) {
    return (
      <section className={t.page}>
        <PageHead title={say("denied")} />
      </section>);
  }
  if (!state.entities.groupView) {
    return (
      <section className={t.page}>
        <PageHead title={say("off.title")} />
        <p>{say("off.text")}</p>
        <a className={o.link} href={hrefOf("entities", "setup")}>
          {say("off.turnOn")}</a>
      </section>
    );
  }
  return <>{p.children}</>;
}
