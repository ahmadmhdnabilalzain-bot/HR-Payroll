import type { AppDeps } from "../deps";
import { Reply, register, type App } from "../http/context";
import { getMeetingInvite } from "../meetings/invite";
import {
  cancelMeeting,
  createMeeting,
  getMeeting,
  listMeetings,
} from "../meetings/meetings";
import { updateMeeting } from "../meetings/update";

export function registerMeetingScheduleRoutes(app: App, deps: AppDeps)
  : void {
  register(app, deps, "listMeetings", listMeetings);
  register(app, deps, "createMeeting", async (ctx) =>
    new Reply(201, await createMeeting(ctx)));
  register(app, deps, "getMeeting", (ctx) => getMeeting(ctx, ctx.params.id));
  register(app, deps, "updateMeeting", (ctx) =>
    updateMeeting(ctx, ctx.params.id));
  register(app, deps, "cancelMeeting", (ctx) =>
    cancelMeeting(ctx, ctx.params.id));
  register(app, deps, "getMeetingInvite", (ctx) =>
    getMeetingInvite(ctx, ctx.params.id));
}
