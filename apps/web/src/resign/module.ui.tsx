import { useDemo } from "../demo/state";
import { defineUi } from "../kernel/ui";
import { Decide } from "./Decide";
import { rowsOf } from "./model";
import { lazyNamed } from "../kernel/lazy";

const ResignView = lazyNamed(
  () => import("./ResignView"), "ResignView");

/** The decision, in place, on the item page. */
function ResignFix(p: { id: string }) {
  const { data, state } = useDemo();
  const r = rowsOf(data, state).find((x) => x.id === p.id);
  return r === undefined ? null : <Decide row={r} />;
}

export default defineUi({
  id: "resign",
  views: () => ({
    resign: ResignView,
  }),
  fixes: () => ({
    resign: (f) => <ResignFix id={f.id} />,
  }),
});
