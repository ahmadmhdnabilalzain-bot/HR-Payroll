import { configure, render } from "@testing-library/react";
import { useEffect, useState } from "react";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DeskRouter } from "../../src/desk/DeskRouter";
import type { DeskDraft } from "../../src/desk/log";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "./story";

/** A desk page is a lazy chunk: on a busy machine the first wait can run
 * past the one second the library allows, so waits get five. */
configure({ asyncUtilTimeout: 5000 });
useFreshStory();

export const source = buildDemoSource();

/** Signs in as a role (and a person) before its children mount. */
export function As(p: { role: Role; meId?: string; hide?: boolean;
  approve?: string; readOnly?: boolean; logs?: readonly DeskDraft[];
  children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: p.meId ?? null,
      seatGrants: [], readOnly: p.readOnly === true } as never);
    for (const entry of p.logs ?? []) {
      dispatch({ type: "desk-log", role: p.role, entry });
    }
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    if (p.approve !== undefined) {
      dispatch({ type: "decide", id: p.approve, verdict: "approve" });
    }
    setReady(true);
  }, [dispatch, p.role, p.meId, p.hide, p.approve, p.readOnly, p.logs]);
  return ready ? <>{p.children}</> : null;
}

export interface Opts { meId?: string; hide?: boolean; approve?: string;
  /** Desk steps already taken when the page opens. */
  logs?: readonly DeskDraft[] }

/** The desk route `#/desk/<rest>` for a seat, in the app's providers. */
export const showDesk = (rest: string[], role: Role = "hr",
  o: Opts = {}) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role={role} {...(o.meId === undefined ? {} : { meId: o.meId })}
          hide={o.hide === true}
          {...(o.approve === undefined ? {} : { approve: o.approve })}
          {...(o.logs === undefined ? {} : { logs: o.logs })}>
          <DeskRouter rest={rest} /></As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);
