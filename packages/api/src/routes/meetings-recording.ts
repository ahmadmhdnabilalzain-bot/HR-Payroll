import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { getMyConsent, putMyConsent } from "../meetings/consent";
import { downloadRecording } from "../meetings/download";
import {
  listRecordings,
  startRecording,
  stopRecording,
} from "../meetings/recording";

export function registerMeetingRecordingRoutes(app: App, deps: AppDeps)
  : void {
  register(app, deps, "getMyConsent", (ctx) =>
    getMyConsent(ctx, ctx.params.id));
  register(app, deps, "putMyConsent", (ctx) =>
    putMyConsent(ctx, ctx.params.id));
  register(app, deps, "startRecording", (ctx) =>
    startRecording(ctx, ctx.params.id));
  register(app, deps, "stopRecording", (ctx) =>
    stopRecording(ctx, ctx.params.id));
  register(app, deps, "listRecordings", (ctx) =>
    listRecordings(ctx, ctx.params.id));
  register(app, deps, "downloadRecording", (ctx) =>
    downloadRecording(ctx, ctx.params.id, ctx.params.recordingId));
}
