import { formatAed } from "@payroll/engine";
import { useState } from "react";
import { stepsFor, typeShowsPay } from "../../asks/model";
import { ChainSteps, longDate } from "../../asks/parts";
import type {
  RequestTypeId,
  SignRole,
  SignStepRule,
} from "../../demo/data/signing-types";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { NotFound } from "../../people/papers/Outside";
import b from "../../ui/button.module.css";
import { HireSettings } from "../../hirepol/Settings";
import { AdvPolicyPanel } from "../../leaveadv/Policy";
import { ChainSetting } from "../../payrun/flow/ChainSetting";
import { Card, SectionHeader, Timeline } from "../../ui/kit";
import { ListChecks } from "../../ui/kit/icons";
import { FilterList, PageFoot, PageHead } from "../../ui/templates";
import tf from "../../ui/templates/templates.module.css";
import { useMaskText } from "../../ui/mask";
import { useToast } from "../../ui/Toast";
import c from "./signing.module.css";

const LIST = hrefOf("setup", "who-signs");

/** Rows a flow reads today: letters, access and expense claims. Time off
 * and hiring keep their own routing for now (the table holds them for the
 * item pages' owner and informed columns). */
const routed = (r: { group: string }): boolean =>
  r.group === "letters" || r.group === "access" || r.group === "money" ||
  r.group === "it";

/** Holders behind a role, named (the line manager differs per person). */
function holderText(d: ReturnType<typeof useDemo>["data"], role: SignRole,
  sample: string, t: T): string {
  if (role === "line-manager") return t("swSetup.wsLineManager");
  const step = d.signing.chain("noc", sample, [{ role, turnaroundDays: 1,
    onlyAbove: null }]).steps[0];
  return step?.name ?? t("swSetup.wsNobodyLower");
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
  const { t } = useLocale();
  const sample = data.people.personas().employeeId;
  const roleText = data.signing.roleText;
  const mask = useMaskText();
  return (
    <>
    <FilterList title={t("swSetup.wsTitle")}
      lede={t("swSetup.wsLede")}
      rows={data.signing.table.filter(routed)} rowKey={(r) => r.type}
      searchText={(r) => r.label}
      rowHref={(r) => hrefOf("setup", "who-signs", r.type)}
      columns={[
        { key: "n", label: t("swSetup.shRequest"), render: (r) => r.label },
        { key: "s", label: t("swSetup.wsColSignedOrder"), render: (r) =>
          stepsFor(data, state, r.type).map((x) => `${roleText[x.role]} (${
            holderText(data, x.role, sample, t)})${x.onlyAbove === null ? ""
            : r.type.startsWith("it-") ? t("swSetup.wsOnlyClass", {
              cls: x.onlyAbove >= data.it.limits.B ? "B" : "A" })
              : mask(t("swSetup.wsOnlyAbove",
                { amount: formatAed(x.onlyAbove) }))}`)
          .join(t("swSetup.sgnThen")) },
        { key: "o", label: t("swSetup.wsOwner"),
          render: (r) => roleText[r.owner] },
        { key: "i", label: t("swSetup.wsInformed"), render: (r) =>
          r.informed.length === 0 ? t("swSetup.wsNobody")
            : r.informed.map((x) => roleText[x]).join(", ") },
        { key: "d", label: t("swSetup.tplReadyIn"), end: true,
          render: (r) => t("swSetup.sgnWorkingDays",
            { count: r.slaDays }) },
      ]}
      empty={t("swSetup.wsEmpty")} />
    <ChainSetting />
    <HireSettings />
    <AdvPolicyPanel />
    </>
  );
}

function WhoSignsEdit(p: { type: RequestTypeId }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const row = data.signing.table.filter(routed).find((r) =>
    r.type === p.type);
  const current = row === undefined ? [] : stepsFor(data, state, p.type);
  const [steps, setSteps] = useState<SignStepRule[]>(() => [...current]);
  const [error, setError] = useState<string | null>(null);
  if (row === undefined) {
    return <NotFound what="request type" back={t("swSetup.wsTitle")}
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
      .join(t("swSetup.sgnThen"))}`;
    dispatch({ type: "signing-edit", edit: { type: p.type, steps,
      by: me, on: data.signing.asOf, what } });
    toast.show(t("swSetup.wsToastSaved"), () => dispatch({ type: "signing-undo",
      requestType: p.type }));
  };
  return (
    <div className={c.page}>
      <PageHead title={row.label} back={{ label: t("swSetup.wsTitle"),
        href: LIST }} lede={t("swSetup.wsLedeOwner",
          { owner: roleText[row.owner] }) +
          (row.informed.length === 0 ? "" : t("swSetup.wsLedeInformed",
            { list: row.informed.map((x) => roleText[x]).join(", ") })) +
          (showsPay ? t("swSetup.wsLedeShowsPay") : "")} />
      <div className={c.grid}>
        <Card as="section" labelledBy="ws-steps" container className={c.main}>
          <div className={c.stack}>
            <SectionHeader level={2} id="ws-steps"
              title={t("swSetup.wsSteps")} />
            {!gm && (<p className={c.muted}>{t("swSetup.wsOnlyGm")}</p>)}
            {steps.map((x, i) => (
              <div key={i} className={c.step}>
                <label className={tf.field}>{t("swSetup.wsStepN", { n: i + 1 })}
                  <select value={x.role} disabled={!gm} onChange={(e) =>
                    set(i, { role: e.target.value as SignRole })}>
                    {data.signing.roles.map((r) => (
                      <option key={r} value={r}>{roleText[r]}</option>))}
                  </select>
                  <small>{t("swSetup.wsIfAway", {
                    role: roleText[data.signing.delegateOf[x.role]]
                      .toLowerCase() })}</small>
                </label>
                {p.type.startsWith("it-") && i < steps.length - 1 && (
                  <label className={tf.field}>{t("swSetup.wsSignsWhen")}
                    <select disabled={!gm} value={x.onlyAbove === null
                      ? "none" : x.onlyAbove >= data.it.limits.B ? "B"
                        : "A"} onChange={(e) => set(i, { onlyAbove:
                        e.target.value === "none" ? null
                          : data.it.limits[e.target.value as "A" | "B"] })}>
                      <option value="none">{t("swSetup.wsAlways")}</option>
                      <option value="A">{t("swSetup.wsAboveA")}</option>
                      <option value="B">{t("swSetup.wsAboveB")}</option>
                    </select>
                  </label>)}
                <label className={tf.field}>{t("swSetup.wsDays")}
                  <select value={String(x.turnaroundDays)} disabled={!gm}
                    onChange={(e) => set(i, { turnaroundDays:
                      Number(e.target.value) })}>
                    {[1, 2, 3, 5].map((n) => (
                      <option key={n} value={String(n)}>{n}</option>))}
                  </select>
                </label>
                {gm && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    aria-label={t("swSetup.wsRemoveStep", { n: i + 1 })}
                    onClick={() => setSteps((xs) => xs.filter((_, j) =>
                      j !== i))}>{t("swSetup.wsRemove")}</button>)}
              </div>
            ))}
            {gm && (
              <div className={c.actions}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  disabled={steps.length >= 4} onClick={() => setSteps((xs) =>
                    [...xs, { role: "gm", turnaroundDays: 1,
                      onlyAbove: null }])}>
                  {t("swSetup.wsAddStep")}</button>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={save}>{t("swSetup.shSave")}</button>
              </div>)}
            {error !== null && (
              <Card variant="tinted" tone="attention" pad="sm" informational>
                <p className={c.note} role="alert">{error}</p>
              </Card>)}
            {nobody > 0 && (
              <Card variant="tinted" tone="attention" pad="sm" informational>
                <p className={c.note}>{t("swSetup.wsNobodyWarn", { nobody,
                  total: people.length })}</p>
              </Card>)}
          </div>
        </Card>
        <Card as="section" labelledBy="ws-example" informational
          className={c.side}>
          <div className={c.stack}>
            <SectionHeader level={2} id="ws-example"
              title={t("swSetup.wsForGoesTo",
                { name: data.people.person(sample)?.name.en ?? "" })} />
            <p className={c.route}>{mask(data.signing.chainText(chain))}</p>
            <ChainSteps chain={chain.steps} current={1} />
            <SectionHeader level={3} title={t("swSetup.shChanges")} />
            {log.length === 0 ? <p className={c.muted}>
              {t("swSetup.wsNoChanges")}</p> : (
              <Timeline label={t("swSetup.shChanges")} dense
                items={log.map((e) => ({ id: String(e.seq),
                  date: longDate(e.on), icon: ListChecks, informational: true,
                  title: t("swSetup.wsLogBy", { what: e.what,
                    name: data.people.person(e.by)?.name.en ?? e.by }) }))} />)}
          </div>
        </Card>
      </div>
      <PageFoot />
    </div>
  );
}
