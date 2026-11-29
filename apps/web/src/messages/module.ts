import { defineModule, slice } from "../kernel/define";
import {
  MESSAGES_INITIAL,
  type MessagesAction,
  type MessagesSlice,
  reduceMessages,
} from "../demo/messages-state";
import { AREAS as MESSAGES_AREAS } from "../nav/areas/messages";
import { messageNotes } from "./model";

declare module "../demo/state" {
  interface DemoState extends MessagesSlice {}
  interface ActionMap { messages: MessagesAction }
  interface SectionMap { messages: true }
}

export default defineModule({
  id: "messages",
  sections: ["messages"],
  slices: () => [
    slice<MessagesAction>({ id: "messages", initial: MESSAGES_INITIAL,
      types: {
        "chat-ack": true, "chat-read": true, "chat-send": true,
        "chat-start": true, "chat-vote": true,
      },
      reduce: reduceMessages }),
  ],
  areas: () => [{ group: "messages", areas: MESSAGES_AREAS }],
  notes: () => [
    { id: "messages", place: "lead",
      provide: (d, s) => messageNotes(d, s) },
  ],
});
