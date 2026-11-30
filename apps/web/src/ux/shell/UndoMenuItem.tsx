import { Icon } from "../../ui/Icon";
import { openUndoHistory } from "./bus";
import { useWords } from "./words";

/** The person menu's "Undo history" row (shell/RoleMenu.tsx). */
export function UndoMenuItem(p: { className?: string | undefined;
  onDone(): void }) {
  const say = useWords();
  return (
    <button type="button" role="menuitem" className={p.className}
      aria-keyshortcuts="Alt+Shift+U" onClick={() => {
        p.onDone();
        openUndoHistory();
      }}>
      <Icon name="undo" size={18} />
      <span style={{ flex: 1, textAlign: "start" }}>{say("undo.menu")}</span>
    </button>
  );
}
