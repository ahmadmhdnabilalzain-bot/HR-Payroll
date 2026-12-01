import { Suspense, use } from "react";
import { loadTimeSource } from "../demo/data/time-load";
import { useDemo } from "../demo/state";
import { defineUi } from "../kernel/ui";
import { CaseActions } from "./CaseActions";
import { SickActions } from "./SickCase";
import { parseSuggestionId, suggestionsFor } from "./suggest";
import { SuggestActions } from "./Suggest";
import { Skeleton } from "../ui/Skeleton";
import { lazyNamed } from "../kernel/lazy";

const WarningsView = lazyNamed(
  () => import("./WarningsView"), "WarningsView");

/** The actions, in place, on the item page: a suggestion's book and
 * decline, or a case's statement, sign-off, grievance and take-back. */
function SuggestFix(p: { id: string }) {
  const { data, state } = useDemo();
  const time = use(loadTimeSource()).data;
  const at = parseSuggestionId(p.id);
  const g = at === null ? undefined : suggestionsFor(data, state, time,
    at.employeeId).find((x) => x.ruleId === at.ruleId);
  return g === undefined ? null : <SuggestActions g={g} />;
}

function WarningFix(p: { id: string }) {
  const { state } = useDemo();
  if (p.id.includes(":")) {
    return <Suspense fallback={<Skeleton height="4rem" />}>
      <SuggestFix id={p.id} /></Suspense>;
  }
  const k = state.warnCases.find((x) => x.id === p.id);
  if (k === undefined) return null;
  return k.sick === undefined ? <CaseActions k={k} />
    : <SickActions c={k} />;
}

export default defineUi({
  id: "warnings",
  views: () => ({
    warnings: WarningsView,
  }),
  fixes: () => ({
    warning: (f) => <WarningFix id={f.id} />,
  }),
});
