import { useState } from "react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card, SectionHeader } from "../../ui/kit";
import { ChevronRight } from "../../ui/kit/icons";
import { KitIcon } from "../../ui/kit/KitIcon";
import { maskNode, useMaskText } from "../../ui/mask";
import { LinkItem } from "../../ui/RowLink";
import {
  Empty,
  PageFoot,
  PageHead,
  Sheet,
  type ChangeLogEntry,
  type Setting,
  type SettingsGroup,
} from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import b from "../../ui/button.module.css";
import { connectChoice } from "../more/state";
import { actorOf } from "../rules/actor";
import { Accounting } from "../../gexport/Accounting";
import { ErpNote } from "../../gexport/ErpNote";
import { useSetupErp } from "./load";
import { PostingPreviewBlock, TeamsPreview, TestConnection }
  from "./Preview";
import s from "./erp.module.css";

/** What the settings view shows: its page, groups, log and save rule. */
interface SettingsView {
  title: string;
  lede: string;
  groups: SettingsGroup[];
  log: ChangeLogEntry[];
  /** Only an HR or IT seat may open an edit sheet. */
  canEdit: boolean;
  /** Stores the value; returns an error sentence or null. */
  onSave(key: string, value: string): string | null;
}

/**
 * The connection's settings in kit cards (Visual v2): one card per
 * group, a row of at least 44 px for each setting, an Edit sheet for
 * each editable one (HR and IT only), then the change log. The rows,
 * the sheet and the save rule are the ones the shared settings page
 * had; only the markup is kit markup.
 */
function Settings(p: SettingsView) {
  const { t } = useLocale();
  const mask = useMaskText();
  const [edit, setEdit] = useState<Setting | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const open = (x: Setting): void => {
    setEdit(x);
    setValue(x.value);
    setError(null);
  };
  return (
    <div className={s.page}>
      <PageHead title={p.title} lede={p.lede}
        state={{ word: t("tpl.stateNotConnected") }} />
      {p.groups.map((g) => (
        <Card key={g.title} as="section" ariaLabel={g.title}
          pad="none" className={s.block}>
          <div className={s.head}>
            <SectionHeader title={g.title} />
          </div>
          <ul className={s.list}>
            {g.items.map((x) => {
              const can = p.canEdit && x.editable === true;
              return (
                <LinkItem key={x.key} className={s.row}
                  {...(can ? { onActivate: () => open(x) }
                    : { "data-static": "" })}>
                  <span className={s.text}>
                    <span>{maskNode(mask, x.label)}</span>
                    {x.help !== undefined && (
                      <small>{maskNode(mask, x.help)}</small>)}
                  </span>
                  <span className={s.value}>{maskNode(mask, x.value)}</span>
                  <span className={s.act}>
                    {can && (
                      <button type="button"
                        className={`${b.btn} ${b.quiet} ${s.tap}`}
                        onClick={() => open(x)}>{t("tpl.edit")}
                        <KitIcon icon={ChevronRight} size={16} flip />
                      </button>
                    )}
                  </span>
                </LinkItem>
              );
            })}
          </ul>
        </Card>
      ))}
      <Card as="section" ariaLabel={t("tpl.changes")} pad="none"
        informational className={s.block}>
        <div className={s.head}>
          <SectionHeader title={t("tpl.changes")} />
        </div>
        {p.log.length === 0 ? (
          <div className={s.empty}>
            <Empty compact title={t("tpl.noChanges")} />
          </div>
        ) : (
          <ul className={s.list}>
            {p.log.map((x, i) => (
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
      <Sheet open={edit !== null} title={edit?.label ?? ""}
        onClose={() => setEdit(null)}>
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          if (edit === null) return;
          const err = p.onSave(edit.key, value);
          if (err === null) setEdit(null);
          else setError(err);
        }}>
          <label className={s.field}>
            <span>{edit?.label}</span>
            <input value={value}
              onChange={(e) => setValue(e.target.value)} />
            {edit?.help !== undefined && <small>{edit.help}</small>}
          </label>
          {error !== null && (
            <p className={s.error} role="alert">{error}</p>)}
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

/**
 * S43, S35, S36: one settings page per connection, then what it would
 * send. Nothing is connected in the demo. A switch only changes what
 * the page says; each choice records who, role and day (the shared
 * connection-choices slice) and the toast undoes it.
 */
export function Erp(p: { page: string }) {
  const src = useSetupErp();
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const page = src.pages.find((x) => x.id === p.page);
  if (page === undefined) return null;
  // Journal export has no live connector: plain words, no switch.
  if (page.id === "erp") return <ErpNote />;
  if (page.id === "gl") {
    return (
      <>
        <Accounting />
        <div className={s.rest}><PostingPreviewBlock src={src} /></div>
      </>
    );
  }
  const actor = actorOf(data, state);
  const canEdit = state.role === "hr" || state.role === "it";
  const items = page.groups.flatMap((g) => g.items);
  const keys = new Set(items.map((i) => i.key));

  const groups: SettingsGroup[] = page.groups.map((g) => ({
    title: g.title,
    items: g.items.map((i) => {
      const mine = connectChoice(state.connectEdits, i.key);
      const ask = i.choices === null ? "" : t("swSetup.cnTypeOne",
        { list: i.choices.join(", ") });
      return { key: i.key, label: i.label, help: i.help + ask,
        value: mine === null ? i.value : mine.value,
        editable: canEdit && i.choices !== null };
    }),
  }));

  const log: ChangeLogEntry[] = state.connectEdits
    .filter((e) => keys.has(e.key)).map((e) => ({
      when: formatDate(e.on, lang), who: `${e.who}, ${e.role}`,
      what: e.undone ? t("swSetup.setUndone", { what: e.what })
        : e.what }));

  const onSave = (key: string, text: string): string | null => {
    const item = items.find((i) => i.key === key);
    if (item?.choices == null) return t("swSetup.rsNotEditable");
    const pick = item.choices.find((c) => c.toLowerCase() ===
      text.trim().toLowerCase());
    if (pick === undefined) {
      return t("swSetup.cnTypeOneErr",
        { list: item.choices.join(", ") });
    }
    const now = connectChoice(state.connectEdits, key)?.value ?? item.value;
    if (now === pick) return t("swSetup.rsAlready");
    const what = t("swSetup.cnWhat", { label: item.label, pick });
    const nextId = state.nextConnect;
    dispatch({ type: "connect-edit", edit: { key, value: pick, what,
      who: actor.who, role: actor.role, on: actor.on } });
    toast.show(t("swSetup.cnToast", { what }), () =>
      dispatch({ type: "connect-undo", id: nextId }));
    return null;
  };

  const lede = t("swW2D.cnLedeFirst", { lede: page.lede,
    notice: page.notice }) + (canEdit ? "" : t("swSetup.cnReadOnly"));
  return (
    <>
      <Settings title={page.title} lede={lede} groups={groups} log={log}
        canEdit={canEdit} onSave={onSave} />
      <div className={s.rest}>
        <TestConnection key={page.id} result={page.testResult} />
        <TeamsPreview src={src} />
      </div>
    </>
  );
}
