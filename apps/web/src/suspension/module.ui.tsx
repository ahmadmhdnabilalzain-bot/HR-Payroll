import { useDemo } from "../demo/state";
import { defineUi } from "../kernel/ui";
import { CaseActions } from "./Actions";
import { lazyNamed } from "../kernel/lazy";

const SuspensionView = lazyNamed(
  () => import("./SuspensionView"), "SuspensionView");

function SuspensionFix(p: { id: string }) {
  const { state } = useDemo();
  const k = state.suspCases.find((x) => x.id === p.id);
  return k === undefined ? null : <CaseActions k={k} />;
}

export default defineUi({
  id: "suspension",
  views: () => ({ suspension: SuspensionView }),
  fixes: () => ({ suspension: (f) => <SuspensionFix id={f.id} /> }),
});
