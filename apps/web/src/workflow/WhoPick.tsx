import type { Who } from "./types";
import { useWorkflow } from "./useWorkflow";
import { ROLE_IDS, type WfKey } from "./words";
import w from "./workflow.module.css";

/**
 * Who a step names: a role (resolved per request: the line manager
 * differs per requester) or a named person. Two drop-downs, never free
 * text, so a route can only name someone who exists.
 */
export function WhoPick(p: { value: Who; onChange(next: Who): void;
  label: string; idBase: string }) {
  const o = useWorkflow();
  const { say } = o;
  const kindId = `${p.idBase}-kind`;
  const whoId = `${p.idBase}-who`;
  return (
    <div className={w.pair}>
      <label className={w.field} htmlFor={kindId}>
        <span>{say("step.kind")}</span>
        <select id={kindId} value={p.value.kind} onChange={(e) =>
          p.onChange({ kind: e.target.value === "person" ? "person"
            : "role", id: "" })}>
          <option value="role">{say("kind.role")}</option>
          <option value="person">{say("kind.person")}</option>
        </select>
      </label>
      <label className={w.field} htmlFor={whoId}>
        <span>{p.label}</span>
        <select id={whoId} value={p.value.id} onChange={(e) =>
          p.onChange({ kind: p.value.kind, id: e.target.value })}>
          <option value="">{say("who.choose")}</option>
          {p.value.kind === "role"
            ? ROLE_IDS.map((r) => (
              <option key={r} value={r}>{say(`role.${r}` as WfKey)}</option>))
            : o.people.map((x) => (
              <option key={x.id} value={x.id}>{x.name}</option>))}
        </select>
      </label>
    </div>
  );
}
