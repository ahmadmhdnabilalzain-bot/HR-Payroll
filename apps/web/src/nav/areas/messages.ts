// NEEDS NATIVE REVIEW: the Arabic label is authored by Claude.
import { totalUnread } from "../../messages/model";
import type { Area } from "../types";

/** In-app messages: direct and group chats, the team channel and
 * announcements. Every role, the IT manager too (each sees only the
 * chats they are in). Its own group, so no tabs sit over the chat. */
export const AREAS: readonly Area[] = [
  { id: "me.messages", section: "me", group: "messages",
    label: { en: "Messages", ar: "الرسائل" }, status: "live",
    archetype: "custom", route: { section: "messages" },
    count: (c) => totalUnread(c.data, c.state),
    keywords: "message chat talk write direct group team announcements " +
      "conversation inbox reply" },
];
