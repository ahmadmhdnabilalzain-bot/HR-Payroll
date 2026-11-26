import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  getTranscript,
  putSpeakerMap,
  requestTranscript,
} from "../meetings/transcript";

export function registerMeetingTranscriptRoutes(app: App, deps: AppDeps)
  : void {
  register(app, deps, "requestTranscript", (ctx) =>
    requestTranscript(ctx, ctx.params.id, ctx.params.recordingId));
  register(app, deps, "getTranscript", (ctx) =>
    getTranscript(ctx, ctx.params.id));
  register(app, deps, "putSpeakerMap", (ctx) =>
    putSpeakerMap(ctx, ctx.params.id));
}
