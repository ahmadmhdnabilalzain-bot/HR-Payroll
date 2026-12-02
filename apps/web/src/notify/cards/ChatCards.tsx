import { useState } from "react";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";
import { Empty, PageFoot, PageHead } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import type { ViewProps } from "../../kernel/ui";
import { buildCard, cardText, KINDS, KIND_LABEL, TOOLS, type CardKind,
  type PendingDecision, type Tool } from "./cards";
import { pendingDecisions } from "./pending";
import { checkTarget, demoWebhook, intentOf } from "./webhook";
import { hasText, useT, type TextKey } from "./text";
import type { CardSettings } from "./state";
import type { DeliveryState } from "../port";
import s from "./chatcards.module.css";

const KIND_KEY: Record<CardKind, TextKey> = { leave: "kLeave",
  expense: "kExpense", "pay-run": "kPayRun", hiring: "kHiring",
  document: "kDocument" };

const POST_TONE: Record<DeliveryState, KitTone> = { queued: "neutral",
  delivered: "positive", failed: "critical" };

const SAMPLE: PendingDecision = { id: "sample", kind: "leave",
  requester: { en: "Sample person", ar: "شخص نموذجي" },
  title: { en: "Annual leave, five days", ar: "إجازة سنوية، خمسة أيام" },
  due: "2026-12-01", path: "#/item/decision/sample" };

/** The card as a mock in HTML (never an iframe, never posted). */
function Mock(p: { tool: Tool; d: PendingDecision | null }) {
  const { lang } = useLocale();
  const t = useT();
  const x = cardText(p.d, lang);
  return (
    <Card pad="none" informational>
      <div className={s.mock} data-tool={p.tool} data-testid="card-mock"
      role="group" aria-label={t("mockLabel", { tool:
        t(p.tool) })}>
      <p className={s.mockHead}>{x.header}</p>
      <dl className={s.facts}>
        {x.facts.map((f) => (
          <div key={f.label} style={{ display: "contents" }}>
            <dt>{f.label}</dt><dd>{f.value}</dd></div>))}
      </dl>
      <div className={s.mockBtns} aria-hidden="true">
        <span className={s.mockBtn}>{x.signOff}</span>
        <span className={s.mockBtn}>{x.decline}</span>
      </div>
      <p className={s.mockFoot}>{x.footer}</p>
    </div></Card>
  );
}

/** `#/notify-cards`: the setting, a preview, a test post, what waits
 * and the post log. HR and the General manager edit; IT reads. */
export function ChatCards(_p: ViewProps) {
  const t = useT();
  const { lang } = useLocale();
  const toast = useToast();
  const { data, state, dispatch } = useDemo();
  const nc = state.notifyCards;
  const set = nc.settings;
  const [target, setTarget] = useState(set.target);
  const [err, setErr] = useState<string | null>(null);
  const [json, setJson] = useState(false);
  const [pick, setPick] = useState("");
  if (state.role !== "hr" && state.role !== "gm" && state.role !== "it") {
    return (
      <section className={s.page}>
        <PageHead title={t("title")} />
        <Card informational pad="md">
          <p className={s.muted} role="status">{t("outside")}</p>
        </Card>
        <PageFoot />
      </section>
    );
  }
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const by = data.people.person(personFor(data, state.role))?.name.en ??
    "Unknown";
  const on = data.people.asOf;
  const pending = pendingDecisions(data, state);
  const chosen = pending.find((d) => d.id === pick) ?? pending[0] ?? null;
  const shown = chosen ?? SAMPLE;
  const save = (next: CardSettings): void => {
    dispatch({ type: "ncards-setting", settings: next, by, on });
    toast.show(t("toastSaved"));
  };
  const saveTarget = (): void => {
    const bad = checkTarget(target);
    setErr(bad);
    if (bad === null) save({ ...set, target: target.trim().toLowerCase() });
  };
  const post = (d: PendingDecision | null): void => {
    const ch = demoWebhook();
    const seq = nc.nextSeq;
    const r = ch.prepare(intentOf(set.tool, set.target, d, seq));
    if (!r.ok) { setErr(r.code); return; }
    setErr(null);
    const rec = ch.send(r.prepared);
    dispatch({ type: d === null ? "ncards-test" : "ncards-decision",
      post: { reference: rec.reference, decisionId: d?.id ?? null,
        kind: d?.kind ?? "test", tool: set.tool,
        target: r.prepared.to, by, on } });
    const st = ch.status(rec, r.prepared);
    dispatch({ type: "ncards-settle", reference: rec.reference,
      state: st.state, reason: st.reason, by, on });
    toast.show(t("toastPosted", { ref: rec.reference,
      state: t(st.state) }));
  };
  const demoSignOff = (): void => {
    if (chosen === null) return;
    history.replaceState(null, "", `?act=sign-off${location.hash}`);
    location.hash = chosen.path;
  };
  const card = buildCard(set.tool, shown === SAMPLE ? SAMPLE : shown, lang);
  const text = (k: string): string => hasText(k) ? t(k) : k;
  return (
    <section className={s.page} aria-labelledby="cc-h">
      <PageHead id="cc-h" title={t("title")}
        lede={t("lede") + (may ? "" : ` ${t("readOnly")}`)} />
      <p className={s.muted}>{t("demoNote")}</p>
      <Card as="section" labelledBy="cc-setting" pad="md" container
        className={s.block}>
        <SectionHeader id="cc-setting" level={2} title={t("setting")} />
        <label className={s.check}>
          <input type="checkbox" checked={set.on} disabled={!may}
            onChange={(e) => save({ ...set, on: e.target.checked })} />
          {t("on")}</label>
        <fieldset className={s.fields}>
          <legend className={s.label}>{t("tool")}</legend>
          <div className={s.row}>
            {TOOLS.map((x) => (
              <label key={x} className={s.check}>
                <input type="radio" name="cc-tool" checked={set.tool === x}
                  disabled={!may}
                  onChange={() => save({ ...set, tool: x })} />
                {t(x)}</label>))}
          </div>
        </fieldset>
        <div className={s.block}>
          <label className={s.label} htmlFor="cc-target">{t("target")}</label>
          <div className={s.row}>
            <input id="cc-target" className={s.input} value={target}
              disabled={!may} autoComplete="off" spellCheck={false}
              aria-describedby="cc-target-help"
              onChange={(e) => setTarget(e.target.value)} />
            {may && <button type="button" onClick={saveTarget}
              className={`${b.btn} ${b.secondary} ${s.tap}`}>
              {t("saveTarget")}</button>}
          </div>
          <p id="cc-target-help" className={s.muted}>{t("targetHelp")}</p>
          {err !== null && <p className={s.error} role="alert">
            {text(err)}</p>}
        </div>
        <fieldset className={s.fields}>
          <legend className={s.label}>{t("kinds")}</legend>
          <div className={s.row}>
            {KINDS.map((k) => (
              <label key={k} className={s.check}>
                <input type="checkbox" checked={set.kinds.includes(k)}
                  disabled={!may}
                  onChange={(e) => save({ ...set, kinds: e.target.checked
                    ? [...set.kinds, k] : set.kinds.filter((x) =>
                      x !== k) })} />
                {t(KIND_KEY[k])}</label>))}
          </div>
        </fieldset>
      </Card>
      <Card as="section" labelledBy="cc-preview" pad="md" container
        className={s.block}>
        <SectionHeader id="cc-preview" level={2} title={t("previewTitle")} />
        {pending.length > 1 && <div className={s.row}>
          <label className={s.label} htmlFor="cc-pick">
            {t("previewWith")}</label>
          <select id="cc-pick" className={s.input}
            value={chosen?.id ?? ""} onChange={(e) =>
              setPick(e.target.value)}>
            {pending.map((d) => (
              <option key={d.id} value={d.id}>
                {KIND_LABEL[d.kind][lang]}: {d.title[lang]}</option>))}
          </select></div>}
        {chosen === null && <p className={s.muted}>{t("sample")}</p>}
        <Mock tool={set.tool} d={shown} />
        <div className={s.row}>
          <button type="button" aria-pressed={json}
            className={`${b.btn} ${b.secondary} ${s.tap}`}
            onClick={() => setJson(!json)}>
            {json ? t("hideJson") : t("showJson")}</button>
          <button type="button" disabled={chosen === null}
            className={`${b.btn} ${b.secondary} ${s.tap}`}
            onClick={demoSignOff}>{t("demoSignOff")}</button>
        </div>
        <p className={s.muted}>
          {chosen === null ? t("noDecision") : t("demoNote2")}</p>
        {json && <pre className={s.json} data-testid="card-json"
          tabIndex={0}>{JSON.stringify(card, null, 2)}</pre>}
      </Card>
      <Card pad="md" container>
        <div className={s.row}>
          <button type="button" disabled={!may || !set.on}
            className={`${b.btn} ${b.primary} ${s.tap}`}
            onClick={() => post(null)}>{t("postTest")}</button>
          {(!set.on) && <span className={s.muted}>{t("switchOn")}</span>}
        </div>
      </Card>
      <Card as="section" labelledBy="cc-waiting" pad="md" container
        className={s.block}>
        <SectionHeader id="cc-waiting" level={2} title={t("waiting")} />
        {pending.length === 0 && <p className={s.muted}>
          {t("noneWaiting")}</p>}
        {pending.map((d) => {
          const off = !set.kinds.includes(d.kind);
          return (
            <div key={d.id} className={s.waitRow}>
              <div className={s.waitWhat}>
                <span>{d.title[lang]}</span>
                <span className={s.muted}>{KIND_LABEL[d.kind][lang]}
                  {" · "}{d.requester[lang]}</span>
              </div>
              <div className={s.row}>
                {off && <span className={s.muted}>{t("kindOff")}</span>}
                <button type="button" disabled={!may || !set.on || off}
                  aria-label={`${t("postChat")}: ${d.title[lang]}`}
                  className={`${b.btn} ${b.secondary} ${s.tap}`}
                  onClick={() => post(d)}>{t("postChat")}</button>
              </div>
            </div>);
        })}
      </Card>
      {/* No name on the card: the log's scroll region below is named
       * "log", and a card named the same would be a second landmark
       * of that name. */}
      <Card pad="md" informational className={s.block}>
        <SectionHeader level={2} title={t("log")} />
        {nc.posts.length === 0 ? <Empty compact title={t("logEmpty")} /> : (
          <div className={s.scroll} tabIndex={0} role="region"
            aria-label={t("log")}>
            <table className={s.table} data-testid="post-log">
              <thead><tr>
                {(["cRef", "cWhat", "cTool", "cTarget", "cState",
                  "cWhen"] as const).map((k) => (
                  <th key={k} scope="col">{t(k)}</th>))}
              </tr></thead>
              <tbody>
                {[...nc.posts].reverse().map((p) => (
                  <tr key={p.seq}>
                    <td>{p.reference}</td>
                    <td>{p.kind === "test" ? t("test")
                      : t(KIND_KEY[p.kind])}</td>
                    <td>{t(p.tool)}</td>
                    <td>{p.target}</td>
                    <td><StatusChip tone={POST_TONE[p.state]} quiet>
                      {t(p.state)}</StatusChip>
                      {p.reason !== "" && <><br />
                        {text(p.reason)}</>}</td>
                    <td>{p.on}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>)}
      </Card>
      <PageFoot />
    </section>
  );
}
