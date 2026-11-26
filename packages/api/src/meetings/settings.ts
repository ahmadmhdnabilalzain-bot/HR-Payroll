import {
  MEDIA_HOSTING_NOTE,
  MEETING_DEFAULTS,
  MEETING_PROCESSORS,
  MEETING_SETTINGS_NOTE,
  MEETINGS_LAUNCH_CHECKLIST,
  type MeetingCompliance,
  type MeetingProviders,
  type MeetingSettings,
  type MeetingSettingsBody,
  type MeetingSettingsUpdate,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { meetingAudit } from "./audit";
import { launchState } from "./gate";
import type { MeetingPorts } from "./ports";
import { settingsRow } from "./settings-row";

const state = (on: boolean) => on ? "configured" : "not-configured";

export function meetingProviders(p: MeetingPorts): MeetingProviders {
  return { media: state(p.media.configured),
    recording: state(p.media.recordingSupported),
    transcription: state(p.transcriber.configured),
    language: state(p.language.configured) };
}

export async function getMeetingSettings(tx: Db, deps: HandlerDeps,
  companyId: string): Promise<MeetingSettings> {
  const s = await settingsRow(tx, companyId);
  return { ...s.body, version: s.version,
    launch: launchState(deps.meetings),
    providers: meetingProviders(deps.meetings),
    note: MEETING_SETTINGS_NOTE };
}

type Field = "recordingAllowed" | "transcriptionAllowed" |
  "summariesAllowed";
/** Each switch and the one it needs (Task 1 order). */
const NEEDS: [Field, keyof MeetingSettingsBody][] = [
  ["recordingAllowed", "meetingsEnabled"],
  ["transcriptionAllowed", "recordingAllowed"],
  ["summariesAllowed", "transcriptionAllowed"],
];

function checkDependencies(b: MeetingSettingsBody): void {
  for (const [field, needs] of NEEDS) {
    if (b[field] && !b[needs]) {
      throw new ApiError("SETTING_DEPENDENCY", undefined, { field });
    }
  }
  if ((b.recordingAllowed || b.transcriptionAllowed ||
    b.summariesAllowed) && b.retentionDays === null) {
    throw new ApiError("RETENTION_REQUIRED");
  }
}

function checkProviders(b: MeetingSettingsBody, p: MeetingPorts): void {
  const missing = (provider: string) => new ApiError(
    "MEETING_PROVIDER_NOT_CONFIGURED", undefined, { provider });
  if (b.recordingAllowed && !p.media.recordingSupported) {
    throw missing("recording");
  }
  if (b.transcriptionAllowed && !p.transcriber.configured) {
    throw missing("transcription");
  }
  if (b.summariesAllowed && !p.language.configured) {
    throw missing("language");
  }
}

const KEYS = Object.keys(MEETING_DEFAULTS) as (keyof MeetingSettingsBody)[];

/** Owner with MFA (route); optimistic version; then the rules above. */
export async function putMeetingSettings(
  ctx: ReqCtx<MeetingSettingsUpdate>): Promise<MeetingSettings> {
  const c = ctx.tenant!.companyId;
  const { expectedVersion, ...body } = ctx.body;
  const cur = await settingsRow(ctx.tx, c, true);
  if (cur.version !== expectedVersion) {
    throw new ApiError("SETTINGS_VERSION_CONFLICT");
  }
  if (body.meetingsEnabled && !ctx.deps.meetings.launch.open) {
    throw new ApiError("MEETINGS_LAUNCH_BLOCKED");
  }
  checkDependencies(body);
  checkProviders(body, ctx.deps.meetings);
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `INSERT INTO meeting_settings (company_id, version, body, updated_by,
       updated_at) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (company_id) DO UPDATE SET version = $2, body = $3,
       updated_by = $4, updated_at = $5`,
    [c, cur.version + 1, JSON.stringify(body), ctx.user!.id, at]);
  await meetingAudit(ctx.tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "meeting.settings-updated", entityType: "company",
    entityId: c, data: { changed: KEYS.filter((k) =>
      body[k] !== cur.body[k]) } });
  return getMeetingSettings(ctx.tx, ctx.deps, c);
}

const configuredId = (on: boolean, id: string) => on ? id : null;

/** The register, the launch list and what this server has wired. */
export function getMeetingCompliance(deps: HandlerDeps): MeetingCompliance {
  const p = deps.meetings;
  return { launch: launchState(p), processors: [...MEETING_PROCESSORS],
    configured: { media: configuredId(p.media.configured, p.media.id),
      transcription: configuredId(p.transcriber.configured,
        p.transcriber.id),
      language: configuredId(p.language.configured, p.language.id) },
    checklist: [...MEETINGS_LAUNCH_CHECKLIST],
    hostingNote: MEDIA_HOSTING_NOTE };
}
