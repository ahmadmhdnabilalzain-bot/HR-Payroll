import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { nameOf } from "../recruiting/log";
import b from "../ui/button.module.css";
import ct from "./candtags.module.css";
import { undoable, type Stamp, type TagEntry } from "./entries";
import { sayIn, type Say } from "./words";

/** The newest entries first, each with its undo while it can still be
 * taken back by the person who made it. Taken-back entries stay, marked. */
export function ChangeRows(p: { log: readonly TagEntry[];
  entries: readonly TagEntry[]; who: Stamp; canUndo: boolean;
  onUndo(id: number): void }) {
  const { data } = useDemo();
  const { lang } = useLocale();
  const say = sayIn(lang);
  const shown = [...p.entries].reverse().slice(0, 6);
  if (shown.length === 0) {
    return <p className={ct.quiet}>{say("changes.none")}</p>;
  }
  return (
    <ul className={ct.list}>
      {shown.map((e) => (
        <li key={e.id} className={ct.item}>
          <span className={ct.itemText}>
            <span>{textOf(e, p.log, say)}{e.undone
              ? ` (${say("entry.undone")})` : ""}</span>
            <span className={ct.quiet}>{nameOf(data, e.by)}, {formatDate(
              e.at, lang)}</span>
          </span>
          {p.canUndo && !e.undone && undoable(p.log, e.id, p.who) !== null
            && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => p.onUndo(e.id)}>{say("undo")}</button>
          )}
        </li>
      ))}
    </ul>
  );
}

function textOf(e: TagEntry, log: readonly TagEntry[], say: Say): string {
  switch (e.kind) {
    case "tag-add": return say("entry.added", { tag: e.tag });
    case "tag-remove": return say("entry.removed", { tag: e.tag });
    case "search-save": return say("entry.saved", { name: e.name });
    case "search-delete": {
      const save = log.find((x) => x.id === e.saveId);
      return say("entry.deleted", { name: save?.kind === "search-save"
        ? save.name : "" });
    }
  }
}
