import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Icon } from "../ui/Icon";
import { meOf } from "./model";

/**
 * "Message <name>": a plain link to `#/messages/to/<personId>`, which
 * opens the viewer's direct chat with that person (or a new one, made
 * only when the first message is sent). Nothing for the viewer's own
 * record or for someone who has left. For profiles, org chart boxes,
 * request records and task threads; see apps/web/DEMO.md, Messages.
 *
 * `compact`: the icon alone (an org chart box), named for screen
 * readers; otherwise a secondary button with the words.
 */
export function MessageButton(p: { personId: string; compact?: boolean;
  className?: string }) {
  const { data, state } = useDemo();
  const x = data.people.person(p.personId);
  if (x === null || x.status === "left" || p.personId === meOf(data, state)) {
    return null;
  }
  const label = `Message ${x.name.en}`;
  return (
    <a href={messageHref(p.personId)} data-message-button=""
      className={`${b.btn} ${b.secondary} ${p.className ?? ""}`}
      aria-label={p.compact === true ? label : undefined}
      title={p.compact === true ? label : undefined}>
      <Icon name="chat" />
      {p.compact === true ? null : <span>{label}</span>}
    </a>
  );
}

export const messageHref = (personId: string): string =>
  hrefOf("messages", "to", personId);
