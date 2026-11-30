// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { workflowAudit } from "./audit";
import { workflowNotes } from "./notes";
import {
  reduceWorkflow,
  WORKFLOW_ACTIONS,
  WORKFLOW_INITIAL,
  type WorkflowAction,
  type WorkflowSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends WorkflowSlice {}
  interface ActionMap { workflow: WorkflowAction }
  interface SectionMap { workflow: true }
}

const TYPES = Object.fromEntries(WORKFLOW_ACTIONS.map((t) => [t, true])) as
  Record<WorkflowAction["type"], true>;

/**
 * The workflow builder (LEDGER 24cv, competitor gap 18): HR and the
 * General Manager build a sign-off route per request type and switch
 * it on. Off by default, so every request keeps its fixed chain until
 * someone switches a route on. The request engine asks
 * `customRoute` (asks-hook.ts) when a request is sent.
 */
const AREAS: readonly Area[] = [
  { id: "setup.workflows", section: "setup", group: "access",
    label: { en: "Workflow builder", ar: "منشئ مسارات التوقيع" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "workflow" },
    keywords: "workflow builder custom route sign off chain steps " +
      "parallel condition amount department escalate notify" },
];

export default defineModule({
  id: "workflow",
  sections: ["workflow"],
  slices: () => [
    slice<WorkflowAction>({ id: "workflow", initial: WORKFLOW_INITIAL,
      types: TYPES, reduce: reduceWorkflow }),
  ],
  areas: () => [{ group: "workflow", areas: AREAS }],
  audit: () => [audit<WorkflowAction>(TYPES, (a, c) =>
    workflowAudit(a, c))],
  notes: () => [{ id: "workflow", place: "main",
    provide: (d, s) => workflowNotes(d, s) }],
});
