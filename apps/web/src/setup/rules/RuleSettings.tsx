import { useMemo, useState } from "react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import b from "../../ui/button.module.css";
import { Card, KitIcon, SectionHeader } from "../../ui/kit";
import { ChevronRight } from "../../ui/kit/icons";
import { maskNode, useMaskText } from "../../ui/mask";
import { LinkItem } from "../../ui/RowLink";
import {
  Empty,
  PageFoot,
  PageHead,
  Sheet,
  type ChangeLogEntry,
} from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { actorOf } from "./actor";
import type { T } from "../../i18n/t";
import { packVersions, ruleOf } from "./data";
import s from "./rules.module.css";
import { WORD_KEY } from "./StatusWord";
import { choiceOf, type RuleEdit } from "./state";
import { currentHistory } from "../../config-versions/history";

/** A number a company may choose, held to what the law allows. */
export interface Edit {
  unit: "%" | "days" | "hours";
  min?: number;
  max?: number;
  /** What the limit is, for the error: "The law gives at least". */
  why: string;
}

export interface ItemSpec {
  /** Unique on the page; also the key of a recorded choice. */
  key: string;
  label: string;
  /** A rule of the packs ("ae-time", "timeAnnualLeaveMinDays")... */
  rule?: readonly [string, string];
  /** ...or a value that comes from elsewhere in the data. */
  value?: string;
  help?: string;
  edit?: Edit;
}

export interface GroupSpec {
  title: string;
  items: ItemSpec[];
}

export interface PageSpec {
  title: string;
  lede: string;
  groups: GroupSpec[];
}

/** One settings row as the page draws it. */
interface RowView {
  key: string;
  label: string;
  help: string;
  value: string;
  editable: boolean;
  /** A rule opens its own record (the same link the rule list uses). */
  href: string | undefined;
}

const fmt = (n: number, unit: Edit["unit"]): string =>
  unit === "%" ? `${n}%` : `${n} ${n === 1 ? unit.slice(0, -1) : unit}`;

/** "30", "30 days" or "25%" to a number; null when it is not one. */
export function parseChoice(text: string, unit: Edit["unit"])
  : number | null {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(%|days?|hours?)?\s*$/i.exec(text);
  if (m === null) return null;
  const given = (m[2] ?? "").toLowerCase();
  if (given !== "" && given[0] !== unit[0]) return null;
  return Number(m[1]);
}

/** The error for a choice outside its limits, or null when it fits. */
export function limitError(n: number, e: Edit): string | null {
  if (e.min !== undefined && n < e.min) {
    return `${e.why} ${fmt(e.min, e.unit)}. Enter ${fmt(e.min, e.unit)} ` +
      "or more.";
  }
  if (e.max !== undefined && n > e.max) {
    return `${e.why} ${fmt(e.max, e.unit)}. Enter ${fmt(e.max, e.unit)} ` +
      "or less.";
  }
  return null;
}

/**
 * ST page over rule packs. A rule shows its value, its plain sentence
 * and how sure the source is. Only choices a company may make are
 * editable, only by HR, and never below what the law gives. A choice
 * is recorded with who, role and day and can be undone; it applies to
 * the coming pay months, so no October figure changes.
 *
 * Visual v2: one kit card per group, its title in a SectionHeader and
 * 44 px rows; the change log is a card of its own.
 */
export function RuleSettings(p: { spec: PageSpec }) {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const mask = useMaskText();
  const actor = actorOf(data, state);
  const items = useMemo(() => p.spec.groups.flatMap((g) => g.items),
    [p.spec]);
  const keys = new Set(items.map((i) => i.key));
  const [edit, setEdit] = useState<RowView | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const groups: { title: string; rows: RowView[] }[] = p.spec.groups.map(
    (g) => ({
      title: g.title,
      rows: g.items.map((i) => {
        const r = i.rule === undefined ? null
          : ruleOf(i.rule[0], i.rule[1]);
        const mine = choiceOf(state.ruleEdits, i.key);
        const base = i.value ?? r?.value ?? "";
        const status = r === null ? null : t(WORD_KEY[r.status]);
        const help = [i.help ?? r?.text, mine !== null
          ? t("swSetup.rsYourChoice") : status].filter(Boolean).join(" ");
        const editable = actor.canEdit && i.edit !== undefined;
        return { key: i.key, label: i.label, help,
          value: mine === null || i.edit === undefined ? base
            : fmt(mine.value, i.edit.unit),
          editable,
          href: !editable && i.rule !== undefined
            ? hrefOf("setup", "rules", "packs",
              `${i.rule[0]}:${i.rule[1]}`) : undefined };
      }),
    }));

  const log: ChangeLogEntry[] = [
    ...state.ruleEdits.filter((e) => keys.has(e.key)).map((e) => ({
      when: formatDate(e.on, lang), who: `${e.who}, ${e.role}`,
      what: e.undone ? t("swSetup.setUndone", { what: e.what })
        : e.what })),
    ...baselines(items, (iso) => formatDate(iso, lang), t),
  ];

  const onSave = (key: string, text: string): string | null => {
    const item = items.find((i) => i.key === key);
    const edit = item?.edit;
    if (item === undefined || edit === undefined) return t(
      "swSetup.rsNotEditable");
    const n = parseChoice(text, edit.unit);
    if (n === null) {
      return `Enter a number of ${edit.unit === "%" ? "per cent" : edit.unit}` +
        `, for example ${fmt(edit.min ?? edit.max ?? 1, edit.unit)}.`;
    }
    const bad = limitError(n, edit);
    if (bad !== null) return bad;
    const now = choiceOf(state.ruleEdits, key);
    const was = now === null ? null : fmt(now.value, edit.unit);
    if (was === fmt(n, edit.unit)) return t("swSetup.rsAlready");
    const what = `${item.label} set to ${fmt(n, edit.unit)}`;
    const nextId = state.nextRuleEdit;
    const edit1: RuleEdit = { id: nextId, key, value: n, what,
      who: actor.who, role: actor.role, on: actor.on, undone: false };
    const before = currentHistory(data, state.ruleEdits);
    const after = currentHistory(data, [edit1, ...state.ruleEdits]);
    if (after.length === before.length) return t("swSetup.rsAlready");
    const version = after[after.length - 1]!;
    dispatch({ type: "rule-edit", edit: { key, value: n, what,
      who: actor.who, role: actor.role, on: actor.on } });
    toast.show(t("swSetup.rsToast", { what, n: version.number }),
      () => dispatch({ type: "rule-undo", id: nextId, who: actor.who,
        on: actor.on }),
      { label: t("swSetup.rsSeeChange"),
        href: `#/config-versions/${version.number}` });
    return null;
  };

  const lede = actor.canEdit ? p.spec.lede
    : t("swSetup.rsReadOnly", { lede: p.spec.lede });
  return (
    <div className={s.page}>
      <PageHead title={p.spec.title} lede={lede}
        state={{ word: t("tpl.stateSaved") }} />
      <div className={s.grid}>
        {groups.map((g, gi) => {
          const titleId = `rule-group-${gi}`;
          // A group holds a row that opens (a sheet or a rule record),
          // or it is information only: no row in it has a control.
          const pressable = g.rows.some((x) => x.editable
            || x.href !== undefined);
          return (
            <Card key={g.title} as="section" labelledBy={titleId}
              pad="none" className={s.card} container={pressable}
              informational={!pressable}>
              <div className={s.head}>
                <SectionHeader level={2} id={titleId} title={g.title} />
              </div>
              <ul className={s.list}>
                {g.rows.map((x) => (
                  <LinkItem key={x.key} className={s.row}
                    {...(x.editable ? { onActivate: () => {
                      setEdit(x);
                      setValue(x.value);
                      setError(null);
                    } } : x.href !== undefined ? { href: x.href }
                      // A value with no page of its own: information.
                      : { "data-static": "" })}>
                    <span className={s.text}>
                      <span>{maskNode(mask, x.label)}</span>
                      <small>{maskNode(mask, x.help)}</small>
                    </span>
                    <span className={s.value}>
                      {maskNode(mask, x.value)}
                    </span>
                    {x.editable && (
                      <button type="button"
                        className={`${b.btn} ${b.quiet} ${s.tap}`}
                        onClick={() => {
                          setEdit(x);
                          setValue(x.value);
                          setError(null);
                        }}>{t("tpl.edit")}
                        <KitIcon icon={ChevronRight} size={16} flip />
                      </button>
                    )}
                  </LinkItem>
                ))}
              </ul>
            </Card>
          );
        })}
        <Card as="section" labelledBy="rule-log" pad="none"
          className={s.card} informational>
          <div className={s.head}>
            <SectionHeader level={2} id="rule-log"
              title={t("tpl.changes")} />
          </div>
          {log.length === 0 ? <Empty compact title={t("tpl.noChanges")} />
            : (
              <ul className={s.list}>
                {log.map((x, i) => (
                  <li key={i} className={s.row}>
                    <span className={s.text}>
                      <span>{x.what}</span><small>{x.who}</small>
                    </span>
                    <span className={s.value}>{x.when}</span>
                  </li>
                ))}
              </ul>
            )}
        </Card>
      </div>
      <Sheet open={edit !== null} title={edit?.label ?? ""}
        onClose={() => setEdit(null)}>
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          if (edit === null) return;
          const err = onSave(edit.key, value);
          if (err === null) setEdit(null);
          else setError(err);
        }}>
          <label className={s.field}>
            <span>{edit?.label}</span>
            <input value={value} onChange={(e) => setValue(e.target.value)} />
            {edit?.help !== undefined && <small>{edit.help}</small>}
          </label>
          {error !== null && <p className={s.error} role="alert">{error}</p>}
          <div className={s.formActions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {t("tpl.save")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setEdit(null)}>{t("tpl.cancel")}</button>
          </div>
        </form>
      </Sheet>
      <PageFoot />
    </div>
  );
}

/** The packs a page reads, as the first lines of its change log. */
function baselines(items: ItemSpec[], when: (iso: string) => string,
  t: T): ChangeLogEntry[] {
  const ids = new Set(items.flatMap((i) =>
    i.rule === undefined ? [] : [i.rule[0]]));
  return packVersions().filter((v) => ids.has(v.packId)).map((v) => ({
    when: when(v.effectiveFrom), who: t("swSetup.rsRuleSet"),
    what: t("swSetup.rsBaseline", { name: v.name,
      version: v.version }) }));
}
