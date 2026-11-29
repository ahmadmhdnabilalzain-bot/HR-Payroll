import { formatAed } from "@payroll/engine";
import { useState } from "react";
import { stepsFor, typeShowsPay } from "../../asks/model";
import { ChainSteps, longDate } from "../../asks/parts";
import s from "../../asks/asks.module.css";
import type {
  RequestTypeId,
  SignRole,
  SignStepRule,
} from "../../demo/data/signing-types";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { NotFound } from "../../people/papers/Outside";
import b from "../../ui/button.module.css";
import { HireSettings } from "../../hirepol/Settings";
import { AdvPolicyPanel } from "../../leaveadv/Policy";
import { ChainSetting } from "../../payrun/flow/ChainSetting";
import { FilterList, PageFoot, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { useMaskText } from "../../ui/mask";
import { useToast } from "../../ui/Toast";

const LIST = hrefOf("setup", "who-signs");

/** Rows a flow reads today: letters, access and expense claims. Time off
 * and hiring keep their own routing for now (the table holds them for the
 * item pages' owner and informed columns). */
const routed = (r: { group: string }): boolean =>
  r.group === "letters" || r.group === "access" || r.group === "money" ||
  r.group === "it";

/** Holders behind a role, named (the line manager differs per person). */
function holderText(d: ReturnType<typeof useDemo>["data"], role: SignRole,
  sample: string): string {
  if (role === "line-manager") return "the person's line manager";
  const step = d.signing.chain("noc", sample, [{ role, turnaroundDays: 1,
    onlyAbove: null }]).steps[0];
  return step?.name ?? "nobody";
}

/**
 * Setup, who signs what: every request type, its steps by role, who
 * owns it and who is kept informed, and how long it takes. HR and the
 * GM read it; the GM changes it (each change checked and audited).
 */
export function WhoSigns(p: { rest: string[] }) {
  if (p.rest[0] !== undefined) {
    return <WhoSignsEdit type={p.rest[0] as RequestTypeId} />;
  }
  return <WhoSignsList />;
}

function WhoSignsList() {
  const { data, state } = useDemo();
  const sample = data.people.personas().employeeId;
  const roleText = data.signing.roleText;
  const mask = useMaskText();
  return (
    <>
    <FilterList title="Who signs what"
      lede={"Each request goes to these roles, in order. The names come " +
        "from the staff list; nobody chooses who signs. The General " +
        "manager can change a chain."}
      rows={data.signing.table.filter(routed)} rowKey={(r) => r.type}
      searchText={(r) => r.label}
      rowHref={(r) => hrefOf("setup", "who-signs", r.type)}
      columns={[
        { key: "n", label: "Request", render: (r) => r.label },
        { key: "s", label: "Signed by, in order", render: (r) =>
          stepsFor(data, state, r.type).map((x) => `${roleText[x.role]} (${
            holderText(data, x.role, sample)})${x.onlyAbove === null ? ""
            : r.type.startsWith("it-") ? `, only above class ${
              x.onlyAbove >= data.it.limits.B ? "B" : "A"}`
              : mask(`, only above ${formatAed(x.onlyAbove)}`)}`)
          .join(", then ") },
        { key: "o", label: "Owner", render: (r) => roleText[r.owner] },
        { key: "i", label: "Kept informed", render: (r) =>
          r.informed.length === 0 ? "Nobody"
            : r.informed.map((x) => roleText[x]).join(", ") },
        { key: "d", label: "Ready in", end: true, render: (r) =>
          `${r.slaDays} working ${r.slaDays === 1 ? "day" : "days"}` },
      ]}
      empty="No request types." />
    <ChainSetting />
    <HireSettings />
    <AdvPolicyPanel />
    </>
  );
}

function WhoSignsEdit(p: { type: RequestTypeId }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const row = data.signing.table.filter(routed).find((r) =>
    r.type === p.type);
  const current = row === undefined ? [] : stepsFor(data, state, p.type);
  const [steps, setSteps] = useState<SignStepRule[]>(() => [...current]);
  const [error, setError] = useState<string | null>(null);
  if (row === undefined) {
    return <NotFound what="request type" back="Who signs what"
      href={LIST} />;
  }
  const gm = state.role === "gm";
  const sample = data.people.personas().employeeId;
  const showsPay = typeShowsPay(data, state, p.type);
  const chain = data.signing.chain(p.type, sample, steps);
  const people = data.people.people().filter((x) => x.status !== "left");
  const nobody = people.filter((x) => data.signing.chain(p.type, x.id,
    steps).warnings.length > 0).length;
  const me = personFor(data, state.role);
  const log = state.signingEdits.filter((e) => e.type === p.type);
  const roleText = data.signing.roleText;
  const mask = useMaskText();
  const set = (i: number, patch: Partial<SignStepRule>): void =>
    setSteps((xs) => xs.map((x, j) => j === i ? { ...x, ...patch } : x));
  const save = (): void => {
    const err = data.signing.checkSteps(p.type, steps, showsPay);
    setError(err);
    if (err !== null) return;
    const what = `${row.label}: ${steps.map((x) => roleText[x.role])
      .join(", then ")}`;
    dispatch({ type: "signing-edit", edit: { type: p.type, steps,
      by: me, on: data.signing.asOf, what } });
    toast.show("Saved. New requests follow it; requests already sent " +
      "keep their chain.", () => dispatch({ type: "signing-undo",
      requestType: p.type }));
  };
  return (
    <div className={s.page}>
      <PageHead title={row.label} back={{ label: "Who signs what",
        href: LIST }} lede={`Owner: ${roleText[row.owner]}. ` +
          (row.informed.length === 0 ? "" : `Kept informed: ${
            row.informed.map((x) => roleText[x]).join(", ")}. `) +
          (showsPay ? "This letter shows pay: no line manager or IT step."
            : "")} />
      <div className={s.split}>
        <section className={s.form} aria-labelledby="ws-steps">
          <h2 id="ws-steps" className={s.sectionTitle}>Steps</h2>
          {!gm && (<p className={s.muted}>Only the General manager can
            change who signs.</p>)}
          {steps.map((x, i) => (
            <div key={i} className={s.stepEdit}>
              <label className={t.field}>Step {i + 1}
                <select value={x.role} disabled={!gm} onChange={(e) =>
                  set(i, { role: e.target.value as SignRole })}>
                  {data.signing.roles.map((r) => (
                    <option key={r} value={r}>{roleText[r]}</option>))}
                </select>
                <small>If away, goes to the{" "}
                  {roleText[data.signing.delegateOf[x.role]]
                    .toLowerCase()}</small>
              </label>
              {p.type.startsWith("it-") && i < steps.length - 1 && (
                <label className={t.field}>Signs when the cost is
                  <select disabled={!gm} value={x.onlyAbove === null
                    ? "none" : x.onlyAbove >= data.it.limits.B ? "B"
                      : "A"} onChange={(e) => set(i, { onlyAbove:
                      e.target.value === "none" ? null
                        : data.it.limits[e.target.value as "A" | "B"] })}>
                    <option value="none">Always</option>
                    <option value="A">Above class A</option>
                    <option value="B">Above class B</option>
                  </select>
                </label>)}
              <label className={t.field}>Days
                <select value={String(x.turnaroundDays)} disabled={!gm}
                  onChange={(e) => set(i, { turnaroundDays:
                    Number(e.target.value) })}>
                  {[1, 2, 3, 5].map((n) => (
                    <option key={n} value={String(n)}>{n}</option>))}
                </select>
              </label>
              {gm && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={`Remove step ${i + 1}`}
                  onClick={() => setSteps((xs) => xs.filter((_, j) =>
                    j !== i))}>Remove</button>)}
            </div>
          ))}
          {gm && (
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={steps.length >= 4} onClick={() => setSteps((xs) =>
                  [...xs, { role: "gm", turnaroundDays: 1,
                    onlyAbove: null }])}>Add a step</button>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={save}>Save</button>
            </div>)}
          {error !== null && <p className={s.warn} role="alert">{error}</p>}
          {nobody > 0 && (
            <p className={s.warn}>For {nobody} of {people.length} people a
              step resolves to nobody. Change the steps before saving.</p>)}
        </section>
        <section className={s.form} aria-labelledby="ws-example">
          <h2 id="ws-example" className={s.sectionTitle}>For{" "}
            {data.people.person(sample)?.name.en}, it goes to</h2>
          <p className={s.route}>{mask(data.signing.chainText(chain))}</p>
          <ChainSteps chain={chain.steps} current={1} />
          <h2 className={s.sectionTitle}>Changes</h2>
          {log.length === 0 ? <p className={s.muted}>No changes yet.</p> : (
            <ul className={s.mine}>
              {log.map((e) => (
                <li key={e.seq} className={s.mineRow}>
                  <span>{e.what}, by{" "}
                    {data.people.person(e.by)?.name.en ?? e.by}</span>
                  <span className={s.muted}>{longDate(e.on)}</span>
                </li>))}
            </ul>)}
        </section>
      </div>
      <PageFoot />
    </div>
  );
}
