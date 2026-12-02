import type { ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { Card } from "../../ui/kit";
import s from "./builder.module.css";
import { builderOn } from "./gate-on";
import { useWV } from "./words-views";

export { builderHiddenIds, builderOn } from "./gate-on";

/** Seats that may switch the builder on: HR and the General manager. */
const MAY_SWITCH = ["hr", "gm"] as const;

/**
 * Wraps each builder page. While the setting is OFF it shows a plain
 * "not on" page (like tenant/NotOn.tsx) and, for HR and the General
 * manager only, the switch. When ON it renders the page.
 */
export function BuilderGate(p: { title: string; children: ReactNode }) {
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const w = useWV();
  if (builderOn(state)) return <>{p.children}</>;
  const may = (MAY_SWITCH as readonly string[]).includes(state.role) &&
    !state.readOnly && state.seatGrants.length === 0;
  const on = (): void => {
    dispatch({ type: "rb-set", on: true });
    toast.show(w("gateDone"), () => dispatch({ type: "rb-set",
      on: false }));
  };
  return (
    <div className={t.page}>
      <PageHead title={w("gateTitle", { title: p.title })}
        lede={`${w("gateLede")} ${may ? "" : w("gateAsk")}`.trim()} />
      <Card pad="md" container>
      <p className={s.actions}>
        {may && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            style={{ minBlockSize: 44 }} onClick={on}>
            {w("gateSwitch")}</button>
        )}
        <a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}
          style={{ minBlockSize: 44 }}>{w("gateHome")}</a>
      </p>
      </Card>
    </div>
  );
}
