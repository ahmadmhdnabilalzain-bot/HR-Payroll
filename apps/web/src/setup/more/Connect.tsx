import { useState, type FormEvent } from "react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { Icon } from "../../ui/Icon";
import { maskNode, useMaskText } from "../../ui/mask";
import { LinkItem } from "../../ui/RowLink";
import type { ChangeLogEntry, SettingsGroup } from "../../ui/templates";
import { Empty } from "../../ui/templates/Empty";
import { PageFoot } from "../../ui/templates/PageFoot";
import { PageHead } from "../../ui/templates/PageHead";
import { Sheet } from "../../ui/templates/Sheet";
import { useToast } from "../../ui/Toast";
import { actorOf } from "../rules/actor";
import { useSetupMore } from "./load";
import s from "./more.module.css";
import { connectChoice } from "./state";

type Item = SettingsGroup["items"][number];

/**
 * S32 to S34: one settings page per connection. Nothing is connected
 * in the demo, so a switch changes only what the page says; each
 * choice records who, role and day, and the toast undoes it.
 *
 * Visual v2: the head is PageHead, each group is a kit card with a
 * SectionHeader, and each setting is a row of 44 px or more. The edit
 * sheet and the change log keep their words and behaviour.
 */
export function Connect(p: { page: string }) {
  const { pages } = useSetupMore();
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const mask = useMaskText();
  const [edit, setEdit] = useState<Item | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const page = pages.find((x) => x.id === p.page);
  if (page === undefined) return null;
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
    toast.show(t("swSetup.cnToastYet", { what }), () =>
      dispatch({ type: "connect-undo", id: nextId }));
    return null;
  };

  const openEdit = (x: Item) => {
    setEdit(x);
    setValue(x.value);
    setError(null);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (edit === null || !canEdit) return;
    const err = onSave(edit.key, value);
    if (err === null) setEdit(null);
    else setError(err);
  };

  const lede = t("swW2D.cnLedeFirst", { lede: page.lede,
    notice: page.notice }) + (canEdit ? "" : t("swSetup.cnReadOnly"));
  return (
    <div className={s.page}>
      <PageHead title={page.title} lede={lede}
        badge={<StatusChip tone="neutral" quiet>
          {t("tpl.stateNotConnected")}</StatusChip>} />
      {groups.map((g, gi) => (
        <Card key={g.title} as="section" pad="none" container
          ariaLabel={g.title} className={s.block}>
          <div className={s.head}>
            <SectionHeader level={2} id={`connect-group-${gi}`}
              title={g.title} />
          </div>
          <ul className={s.list}>
            {g.items.map((x) => (
              <LinkItem key={x.key} className={s.row}
                {...(x.editable === true
                  ? { onActivate: () => openEdit(x) }
                  : { "data-static": "" })}>
                <span className={s.text}>
                  <span>{maskNode(mask, x.label)}</span>
                  {x.help !== undefined && (
                    <small>{maskNode(mask, x.help)}</small>)}
                </span>
                <span className={s.value}>{maskNode(mask, x.value)}</span>
                <span className={s.act}>
                  {x.editable === true && (
                    <button type="button"
                      className={`${b.btn} ${b.quiet} ${s.tap}`}
                      onClick={() => openEdit(x)}>{t("tpl.edit")}
                      <Icon name="chevronEnd" size={16} /></button>
                  )}
                </span>
              </LinkItem>
            ))}
          </ul>
        </Card>
      ))}
      <Card as="section" pad="none" informational
        ariaLabel={t("tpl.changes")} className={s.block}>
        <div className={s.head}>
          <SectionHeader level={2} id="connect-changes"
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
      <Sheet open={edit !== null} title={edit?.label ?? ""}
        onClose={() => setEdit(null)}>
        <form className={s.form} onSubmit={submit}>
          <label className={s.field}>
            <span>{edit?.label}</span>
            <input className={s.input} value={value}
              onChange={(e) => setValue(e.target.value)} />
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
