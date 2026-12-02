import { PageHead } from "../ui/templates";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { accessOf } from "./access";
import { useWords } from "./words";
import { Card } from "../ui/kit";
import s from "./overview.module.css";

/** Waits for Group view to be on and for a seat that may look. */
export function GroupGate(p: { children: ReactNode }) {
  const { state } = useDemo();
  const say = useWords();
  if (!accessOf(state).see) {
    return <section><PageHead title={say("denied")} /></section>;
  }
  if (!state.entities.groupView) {
    return (
      <section>
        <PageHead title={say("off.title")} />
        <Card as="div" variant="tinted" tone="info" pad="md" container>
          <p>{say("off.text")}</p>
          <a className={s.link} href={hrefOf("entities", "setup")}>
            {say("off.turnOn")}</a>
        </Card>
      </section>
    );
  }
  return <>{p.children}</>;
}
