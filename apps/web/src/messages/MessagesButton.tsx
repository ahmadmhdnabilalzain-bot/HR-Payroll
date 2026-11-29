import { hrefOf, useRoute } from "../demo/route";
import { useDemo } from "../demo/state";
import { Icon } from "../ui/Icon";
import { totalUnread } from "./model";
import m from "./MessagesButton.module.css";

/** The top bar's Messages icon (laptop and phone), with an ink
 * dot while something is unread; the count is in its name. */
export function MessagesButton(p: { className: string }) {
  const { data, state } = useDemo();
  const route = useRoute();
  const n = totalUnread(data, state);
  const label = n === 0 ? "Messages" : `Messages, ${String(n)} unread`;
  return (
    <a href={hrefOf("messages")} className={`${p.className} ${m.btn}`}
      aria-label={label} title={label}
      aria-current={route.section === "messages" ? "page" : undefined}>
      <Icon name="chat" size={18} />
      {n > 0 && (
        <span className={m.badge} aria-hidden="true" />
      )}
    </a>
  );
}
