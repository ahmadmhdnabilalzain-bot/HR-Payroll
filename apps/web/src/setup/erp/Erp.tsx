import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import {
  SettingsPage,
  type ChangeLogEntry,
  type SettingsGroup,
} from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { connectChoice } from "../more/state";
import { actorOf } from "../rules/actor";
import { Accounting } from "../../gexport/Accounting";
import { ErpNote } from "../../gexport/ErpNote";
import { useSetupErp } from "./load";
import { PostingPreviewBlock, TeamsPreview, TestConnection }
  from "./Preview";
import s from "./erp.module.css";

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
      <SettingsPage title={page.title} lede={lede} groups={groups}
        state={{ word: t("tpl.stateNotConnected") }} log={log}
        {...(canEdit ? { onSave } : {})} />
      <div className={s.rest}>
        <TestConnection key={page.id} result={page.testResult} />
        <TeamsPreview src={src} />
      </div>
    </>
  );
}
