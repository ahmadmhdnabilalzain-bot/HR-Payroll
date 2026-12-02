import { useRef, useState } from "react";
import { chainFor, stepsFor, templatesOf } from "../../asks/model";
import { ChainSteps, LetterView, type LetterDoc } from "../../asks/parts";
import { DownloadPdf, PrintPdf } from "../../pdf";
import { letterDocPdf } from "../../pdf/letter";
import type {
  AskField,
  Audience,
  Letterhead,
  RequestGroup,
  RequestTemplate,
  RequestTypeId,
} from "../../demo/data/signing-types";
import { hrefOf, navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import { NotFound } from "../../people/papers/Outside";
import b from "../../ui/button.module.css";
import { Card, StatusChip } from "../../ui/kit";
import { FilterList, PageFoot, PageHead } from "../../ui/templates";
import tf from "../../ui/templates/templates.module.css";
import { useToast } from "../../ui/Toast";
import c from "./signing.module.css";

const LIST = hrefOf("setup", "request-templates");
const FIELDS: AskField[] = ["purpose", "addressee", "embassy", "bank",
  "system", "level"];
const GROUPS: RequestGroup[] = ["letters", "access"];

/**
 * Setup, request templates (owner's verdict, item 11b): HR and the GM
 * create, edit, duplicate, publish and unpublish the letters staff can
 * ask for. The text uses placeholders filled from the requester's
 * record; the preview uses a real person's record. Every save is
 * checked (known placeholders, pay only where allowed) and audited.
 */
export function Templates(p: { rest: string[] }) {
  return p.rest[0] === undefined ? <TemplateList />
    : <TemplateEdit key={p.rest[0]} id={p.rest[0]} />;
}

function TemplateList() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const rows = templatesOf(data, state);
  return (
    <FilterList title={t("swSetup.tplTitle")}
      lede={t("swSetup.tplLede")}
      rows={rows} rowKey={(x) => x.id} searchText={(x) => x.name}
      rowHref={(x) => hrefOf("setup", "request-templates", x.id)}
      segments={[{ id: "all", label: t("swSetup.shAll"), match: () => true },
        { id: "on", label: t("swSetup.shPublished"),
          match: (x) => x.published },
        { id: "off", label: t("swSetup.shNotPublished"),
          match: (x) => !x.published }]}
      columns={[
        { key: "n", label: t("swSetup.tplColTemplate"),
          render: (x) => x.name },
        { key: "g", label: t("swSetup.shKind"), render: (x) =>
          data.signing.groupText[x.group] },
        { key: "c", label: t("swSetup.shSigned"), render: (x) =>
          stepsFor(data, state, x.signing).map((r) =>
            data.signing.roleText[r.role]).join(t("swSetup.sgnThen")) },
        { key: "s", label: t("swSetup.shStatus"), render: (x) => (
          <StatusChip tone={x.published ? "positive" : "neutral"}>
            {x.published ? t("swSetup.shPublished")
              : t("swSetup.shNotPublished")}</StatusChip>) },
      ]}
      actions={(
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("setup", "request-templates", "new")}>
          {t("swSetup.tplNew")}</a>)}
      empty={t("swSetup.tplEmpty")} />
  );
}

const blank = (n: number): RequestTemplate => ({ id: `tpl-new-${n}`,
  name: "", group: "letters", signing: "employment-proof",
  body: "This letter confirms that {employee name} works at {company} " +
    "as {job title} since {joining date}.\n\nPurpose: {purpose}. This " +
    "letter is issued by the company on request.",
  letterhead: "head-office", fields: ["purpose", "addressee"],
  showsPay: false, audience: "everyone", turnaroundDays: null,
  published: false, summary: "" });

function TemplateEdit(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const all = templatesOf(data, state);
  const found = p.id === "new" ? blank(state.nextAsk)
    : all.find((x) => x.id === p.id) ?? null;
  const [d, setD] = useState<RequestTemplate | null>(found);
  const [error, setError] = useState<string | null>(null);
  const people = data.people.people().filter((x) => x.status !== "left");
  const [who, setWho] = useState(data.people.personas().employeeId);
  const body = useRef<HTMLTextAreaElement>(null);
  if (d === null) {
    return <NotFound what="template" back={t("swSetup.tplBack")}
      href={LIST} />;
  }
  const me = personFor(data, state.role);
  const set = (patch: Partial<RequestTemplate>): void =>
    setD((x) => x === null ? x : { ...x, ...patch });
  const save = (next: RequestTemplate, what: string): boolean => {
    const err = data.signing.checkTemplate(next, stepsFor(data, state,
      next.signing));
    setError(err);
    if (err !== null) return false;
    const fixed = { ...next, summary: next.summary === ""
      ? t("swSetup.tplSummary", { name: next.name }) : next.summary };
    dispatch({ type: "template-save", edit: { template: fixed, by: me,
      on: data.signing.asOf, what } });
    toast.show(t("swSetup.tplToast", { what: `${what[0]!.toUpperCase()}${
      what.slice(1)}` }), () =>
      dispatch({ type: "template-undo", id: fixed.id }));
    return true;
  };
  const isNew = !all.some((x) => x.id === d.id);
  const insert = (k: string): void => {
    const el = body.current;
    const at = el?.selectionStart ?? d.body.length;
    set({ body: `${d.body.slice(0, at)}{${k}}${d.body.slice(at)}` });
  };
  const chain = chainFor(data, state, d.signing, who);
  const choices: Partial<Record<AskField, string>> = {};
  for (const f of d.fields) {
    const first = data.signing.options(f, d.signing)[0];
    if (first !== undefined) choices[f] = first;
  }
  const preview: LetterDoc = { name: d.name === "" ? t("swSetup.tplNew")
    : d.name, body: d.body, letterhead: d.letterhead,
  showsPay: d.showsPay, employeeId: who, choices,
  addressee: data.signing.addressee(choices),
  on: data.signing.asOf, chain: chain.steps, signed: [], draft: true };
  return (
    <div className={c.page}>
      <PageHead title={isNew ? t("swSetup.tplNew") : d.name}
        back={{ label: t("swSetup.tplBack"), href: LIST }}
        badge={<StatusChip tone={d.published ? "positive" : "neutral"}>
          {d.published ? t("swSetup.shPublished")
            : t("swSetup.shNotPublished")}</StatusChip>} />
      <div className={c.grid}>
        <Card as="section" ariaLabel={t("swSetup.tplColTemplate")} container
          className={c.main}>
          <div className={c.stack}>
            <label className={tf.field}>{t("swSetup.shName")}
              <input value={d.name} onChange={(e) =>
                set({ name: e.target.value })} />
            </label>
            <label className={tf.field}>{t("swSetup.shKind")}
              <select value={d.group} onChange={(e) =>
                set({ group: e.target.value as RequestGroup })}>
                {GROUPS.map((g) => (
                  <option key={g} value={g}>{data.signing.groupText[g]}
                  </option>))}
              </select>
            </label>
            <label className={tf.field}>{t("swSetup.tplWho")}
              <select value={d.signing} onChange={(e) =>
                set({ signing: e.target.value as RequestTypeId })}>
                {data.signing.table.filter((r) => r.group === "letters" ||
                  r.group === "access").map((r) => (
                  <option key={r.type} value={r.type}>{r.label}: {stepsFor(
                    data, state, r.type).map((x) =>
                    data.signing.roleText[x.role]).join(t("swSetup.sgnThen"))}
                  </option>))}
              </select>
            </label>
            <label className={tf.field}>{t("swSetup.tplLetterhead")}
              <select value={d.letterhead} onChange={(e) =>
                set({ letterhead: e.target.value as Letterhead })}>
                {(["head-office", "plain"] as const).map((x) => (
                  <option key={x} value={x}>{data.signing.letterheadText[x]}
                  </option>))}
              </select>
            </label>
            <label className={tf.field}>{t("swSetup.tplAudience")}
              <select value={d.audience} onChange={(e) =>
                set({ audience: e.target.value as Audience })}>
                {(["everyone", "confirmed"] as const).map((x) => (
                  <option key={x} value={x}>{data.signing.audienceText[x]}
                  </option>))}
              </select>
            </label>
            <label className={tf.field}>{t("swSetup.tplReadyIn")}
              <select value={d.turnaroundDays === null ? ""
                : String(d.turnaroundDays)} onChange={(e) => set({
                turnaroundDays: e.target.value === "" ? null
                  : Number(e.target.value) })}>
                <option value="">{t("swSetup.tplAsChain")}</option>
                {[1, 2, 3, 5].map((n) => (
                  <option key={n} value={String(n)}>
                    {t("swSetup.sgnWorkingDays", { count: n })}</option>))}
              </select>
            </label>
            <fieldset className={c.checks}>
              <legend className={c.legend}>
                {t("swSetup.tplStaffChoose")}</legend>
              {FIELDS.map((f) => (
                <label key={f} className={c.check}>
                  <input type="checkbox" checked={d.fields.includes(f)}
                    onChange={(e) => set({ fields: e.target.checked
                      ? [...d.fields, f]
                      : d.fields.filter((x) => x !== f) })} />
                  {data.signing.fieldText[f]}
                </label>))}
              <label className={c.check}>
                <input type="checkbox" checked={d.showsPay}
                  onChange={(e) => set({ showsPay: e.target.checked })} />
                {t("swSetup.tplShowPay")}
              </label>
            </fieldset>
            <label className={tf.field}>{t("swSetup.tplText")}
              <textarea ref={body} className={c.body} value={d.body}
                onChange={(e) => set({ body: e.target.value })} />
              <small>{t("swSetup.tplBlankLine")}</small>
            </label>
            <div className={c.chips} aria-label={t("swSetup.tplInsert")}>
              {data.signing.placeholders.filter((k) => k !== "salary" ||
                d.showsPay).map((k) => (
                <button key={k} type="button" className={c.chip}
                  onClick={() => insert(k)}>{`{${k}}`}</button>))}
            </div>
            {error !== null && (
              <Card variant="tinted" tone="attention" pad="sm" informational>
                <p className={c.note} role="alert">{error}</p>
              </Card>)}
            <div className={c.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => { if (save(d, isNew
                  ? t("swSetup.tplWhatCreated")
                  : t("swSetup.tplWhatEdited")) && isNew) {
                  navigate("setup", "request-templates", d.id);
                } }}>{t("swSetup.shSave")}</button>
              {!isNew && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => { const next = { ...d,
                    published: !d.published };
                  if (save(next, next.published
                    ? t("swSetup.tplWhatPublished")
                    : t("swSetup.tplWhatUnpublished"))) setD(next); }}>
                  {d.published ? t("swSetup.tplUnpublish")
                    : t("swSetup.tplPublish")}</button>)}
              {!isNew && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => { const copy = { ...d,
                    id: `tpl-new-${state.nextAsk}`,
                    name: t("swSetup.tplCopy", { name: d.name }),
                    published: false };
                  if (save(copy, t("swSetup.tplWhatDuplicated"))) {
                    navigate("setup", "request-templates", copy.id);
                  } }}>{t("swSetup.tplDuplicate")}</button>)}
            </div>
          </div>
        </Card>
        <Card as="section" ariaLabel={t("swSetup.shPreview")} container
          className={c.side}>
          <div className={c.stack}>
            <label className={tf.field}>{t("swSetup.tplPreviewFor")}
              <select value={who} onChange={(e) => setWho(e.target.value)}>
                {people.map((x) => (
                  <option key={x.id} value={x.id}>{x.name.en}</option>))}
              </select>
            </label>
            {d.group === "letters" && (
              <>
                <LetterView doc={preview} />
                <div className={c.actions}>
                  <DownloadPdf menu={false}
                    label={t("swSetup.tplDownloadPdf")}
                    doc={() => letterDocPdf(data, state.role, preview)} />
                  <PrintPdf doc={() => letterDocPdf(data, state.role,
                    preview)} className={`${b.btn} ${b.quiet}`} />
                </div>
              </>)}
            <p className={c.route}>{data.signing.chainText(chain)}</p>
            <ChainSteps chain={chain.steps} current={1} />
            {chain.warnings.map((w) => (
              <Card key={w} variant="tinted" tone="attention" pad="sm"
                informational>
                <p className={c.note}>{w}</p>
              </Card>))}
          </div>
        </Card>
      </div>
      <PageFoot />
    </div>
  );
}
