import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  addMembers,
  createChannel,
  getChannel,
  joinChannel,
  leaveChannel,
  listChannels,
  removeChannelMember,
  updateChannel,
} from "../chat/channels";
import { openDm } from "../chat/dms";
import { downloadChatFile } from "../chat/files";
import {
  deleteMessage,
  editMessage,
  listMessages,
  postMessage,
} from "../chat/messages";
import {
  dismissReport,
  hideMessage,
  listModeration,
  reportMessage,
} from "../chat/moderation";
import { getChatSettings, putChatSettings } from "../chat/settings";
import { chatStream, chatSync } from "../chat/sync";

/** Plan 17 chat routes (Task 6). */
export function registerChatRoutes(app: App, deps: AppDeps): void {
  const r = (id: string, h: Parameters<typeof register>[3]) =>
    register(app, deps, id, h);
  r("listChannels", listChannels);
  r("createChannel", createChannel);
  r("getChannel", getChannel);
  r("updateChannel", updateChannel);
  r("joinChannel", joinChannel);
  r("leaveChannel", leaveChannel);
  r("addChannelMembers", addMembers);
  r("removeChannelMember", removeChannelMember);
  r("openDm", openDm);
  r("listMessages", listMessages);
  r("postMessage", postMessage);
  r("editMessage", editMessage);
  r("deleteMessage", deleteMessage);
  r("reportMessage", reportMessage);
  r("hideMessage", hideMessage);
  r("listModeration", listModeration);
  r("dismissReport", dismissReport);
  r("downloadChatFile", downloadChatFile);
  r("chatSync", chatSync);
  r("chatStream", async (ctx) => chatStream(ctx));
  r("getChatSettings", getChatSettings);
  r("putChatSettings", putChatSettings);
}
