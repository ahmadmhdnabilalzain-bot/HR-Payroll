import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { endMeeting } from "../meetings/end";
import {
  admit,
  deny,
  leave,
  lock,
  mute,
  muteAll,
  remove,
} from "../meetings/host";
import { joinMeeting } from "../meetings/join";
import { getMeetingRoom } from "../meetings/room";
import { handleMediaWebhook } from "../meetings/webhook";
import {
  consentAdmission,
  consentAdmit,
  onRecordingEnded,
  stopOnEnd,
} from "../meetings/recording-hooks";

export function registerMeetingRoomRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "joinMeeting", (ctx) =>
    joinMeeting(ctx, ctx.params.id, consentAdmission));
  register(app, deps, "getMeetingRoom", (ctx) =>
    getMeetingRoom(ctx, ctx.params.id));
  register(app, deps, "admitParticipant", (ctx) =>
    admit(ctx, ctx.params.id, ctx.params.userId, consentAdmit));
  register(app, deps, "denyParticipant", (ctx) =>
    deny(ctx, ctx.params.id, ctx.params.userId));
  register(app, deps, "removeParticipant", (ctx) =>
    remove(ctx, ctx.params.id, ctx.params.userId));
  register(app, deps, "muteParticipant", (ctx) =>
    mute(ctx, ctx.params.id, ctx.params.userId));
  register(app, deps, "muteAll", (ctx) => muteAll(ctx, ctx.params.id));
  register(app, deps, "lockMeeting", (ctx) => lock(ctx, ctx.params.id));
  register(app, deps, "endMeeting", (ctx) =>
    endMeeting(ctx, ctx.params.id, stopOnEnd));
  register(app, deps, "leaveMeeting", (ctx) => leave(ctx, ctx.params.id));
  register(app, deps, "mediaWebhook", (ctx) =>
    handleMediaWebhook(ctx, onRecordingEnded));
}
