import { nextChatId } from "../demo/messages-state";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { directWith, meOf } from "../messages/model";
import b from "../ui/button.module.css";
import { Icon } from "../ui/Icon";
import { callLine, callsProvider, meetingUrl, roomId } from "./calls";

/**
 * "Start call" beside the chat (24bb): HR only, and only while the
 * setting `calls.provider` is on. It draws a random room id in the
 * click, opens the meeting link from the provider's base address, and
 * writes who started the call and when into the chat (and the audit
 * trail). The app carries no video itself.
 */
export function StartCall(p: { personId: string; className?: string }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const me = meOf(data, state);
  if (state.role !== "hr" || state.readOnly || p.personId === me ||
    callsProvider(state) === "off") return null;
  const person = data.people.person(p.personId);
  if (person === null || person.status === "left") return null;
  const start = (): void => {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const url = meetingUrl(state.absenceSettings.callsBaseUrl,
      roomId(bytes));
    if (url === null) return;
    const at = data.messages.now;
    const who = data.people.person(me)?.name.en ?? me;
    let conv = directWith(data, state, p.personId)?.id ?? null;
    let n = state;
    if (conv === null) {
      conv = nextChatId(state, "c");
      dispatch({ type: "chat-start", conv: { id: conv, kind: "direct",
        title: null, memberIds: [me, p.personId],
        posterIds: [me, p.personId], pinned: false } });
      n = { ...state, nextChat: state.nextChat + 1 };
    }
    dispatch({ type: "chat-send", message: { id: nextChatId(n, "m"),
      conversationId: conv, fromId: me, at, text: callLine(who, at, url),
      files: [], refs: [], replyToId: null, audience: null, poll: null,
      pinned: false } });
    dispatch({ type: "absence-call", call: { withId: p.personId, by: me,
      at, url } });
    window.open(url, "_blank", "noopener");
  };
  return (
    <button type="button" data-start-call=""
      className={`${b.btn} ${b.secondary} ${p.className ?? ""}`}
      onClick={start}>
      <Icon name="chat" />
      <span>{t("absence.startCall")}</span>
    </button>
  );
}
