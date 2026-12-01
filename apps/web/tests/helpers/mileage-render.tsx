import { render } from "@testing-library/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Action } from "../../src/demo/state";
import { MyExpenses } from "../../src/home/extra/MyExpenses";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";

const source = buildDemoSource();

function Probe() {
  const { state } = useDemo();
  return <p data-testid="lines">{JSON.stringify(Object.values(
    state.mileageLines).map((l) => [l.flag, l.km, l.reason]))}</p>;
}

function Steps(p: { actions: Action[]; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null });
    for (const a of p.actions) dispatch(a);
    dispatch({ type: "role", role: "employee" });
    setReady(true);
  }, [dispatch, p]);
  return ready ? <>{p.children}</> : null;
}

export const show = (actions: Action[]) => (sessionStorage.clear(), render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps actions={actions}><MyExpenses /><Probe /></Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>));

