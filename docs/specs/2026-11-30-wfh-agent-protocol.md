# Work-from-home desktop agent protocol, version 1 (30 Nov 2026)

Status: specification and shared code. The protocol is implemented as
pure, tested code in `packages/time-client/src/agent*.ts` (import path
`@payroll/time-client/agent`). The web demo's "Demo agent"
(`apps/web/src/wfhagent`) speaks it today. No installable desktop agent
is built yet (MASTER-FEATURES ATT-019: committed for handover).

The owner's ruling (LEDGER 2026-11-25, 24h, 24r) is part of the
protocol, not a setting: active time only (and, if the company turns it
on, app categories), only while the person is logged as working for remote
work, only after they agree, always with an indicator on screen.

## 1. Never captured (no switch anywhere)

- Screenshots or screen video.
- Keystrokes (no key, count, target or text).
- Page contents.
- Window titles.
- Web addresses.
- Camera and microphone.

An agent declares its capabilities in the handshake. The five capture
capabilities are typed as the literal `false`
(`AgentCapabilities`, `desktop-agent.ts`); `assertAgentCapabilities`
refuses any other value or any unknown key, and the server answers
`FORBIDDEN_CAPABILITY` before it looks at consent.

## 2. Handshake

1. Agent sends `hello`: `protocol` (1), `agentId`, `platform`
   (`macos`, `windows`, `linux`, or `demo`) and `capabilities`.
2. Server checks, in order: protocol version
   (`PROTOCOL_VERSION_UNSUPPORTED`), capabilities
   (`FORBIDDEN_CAPABILITY`), consent (`CONSENT_REQUIRED`).
3. Server answers `welcome` with the consent token, the heartbeat
   period (60 s), the batch limit (240 minutes), whether categories are
   collected and the retention period in days; or `refuse` with a code.

Code: `answerHello` (agent-protocol.ts).

## 3. Consent token

- Issued only for the person's latest decision when it is `granted`
  and names the current notice version.
- Stable id: `ct-<employeeId>-v<noticeVersion>-<grantedAt>`. The same
  decision always gives the same token (`consentTokenFor`).
- Every batch carries the token id. A new notice, a withdrawal or a new
  decision makes the token stale (`CONSENT_TOKEN_STALE`) or missing
  (`CONSENT_REQUIRED`), and the agent stops at once (`tokenStatus`).
- Withdrawal may also move the person's stored samples out of use (to
  the archive; nothing is deleted, LEDGER 24ak).

## 4. Heartbeat

`heartbeat` every 60 seconds with `at` and `state` (`running` or
`paused`). It carries no activity. A missed heartbeat changes nothing
on the server; the agent shows the indicator whatever the network does.

## 5. Active and idle minute batches

- `minutes`: `batchId`, `tokenId`, `attendanceId` (the person's own
  remote attendance record) and 1 to 240 minutes. Agents send about
  60 at a time.
- A minute is exactly `{ at, active, category }`: a whole UTC minute
  (seconds zero), active yes or no, and a category or null. Nothing
  else is accepted.
- Server checks, in order (first failure refuses the whole batch, with
  the minute's index): token, record (`NOT_REMOTE_RECORD`), shape
  (`BATCH_EMPTY`, `BATCH_TOO_LARGE`, `MINUTE_NOT_WHOLE`,
  `BATCH_NOT_IN_ORDER`, `BATCH_DUPLICATE_MINUTE`,
  `CATEGORY_NOT_COLLECTED`), then time (`SAMPLE_OUTSIDE_CLOCKED_TIME`:
  before clock-in, at or after clock-out or the tracked-hours bound;
  `TRACKING_PAUSED`: inside a pause).
- Minutes already stored are duplicates, not errors: uploads are
  idempotent. The answer is `ack` with `accepted` and `duplicates`.

Code: `checkBatch` (agent-batch.ts).

## 6. Pause and resume

- `pause` with `at` and a reason from a fixed list (`break`,
  `personal`, `appointment`, `other`); no free text is sent
  (`PAUSE_REASON_REQUIRED`, `ALREADY_PAUSED`).
- While paused the agent captures nothing and sends no minutes; it
  keeps the indicator on screen and says it is paused.
- `resume` ends the pause (`NOT_PAUSED` when there is none).
- Agent phases: off, handshake, running, paused, refused. Only running
  may capture; handshake, running and paused must show the indicator
  (`stepAgent`, `mayCapture`, `indicatorRequired`).

## 7. Retention purge

- The company sets a retention period in days (1 to 3650,
  `RETENTION_OUT_OF_RANGE`); the product default shown is 30 days, a
  product choice and not law.
- First kept day = today less the period (`retentionKeepFrom`).
  Anything older leaves use and moves to the archive; nothing is
  deleted. The page previews what a new period would move before it is
  saved (`purgePreview`).
- The server tells the agent `purge` with `keepFrom`; the agent drops
  any local copy older than that day.

## 8. Evidence per day

The server's views and the demo build the same day: active minutes,
idle minutes, paused minutes, the hourly split, and a check against
the clocked hours (`dayEvidence`, agent-evidence.ts). Flags are for a
person to review and never change pay:

- `no-clock-out`: departure not logged; tracking stopped at the bound.
- `hours-differ`: clocked and tracked differ by more than 15 minutes.
- `mostly-idle`: more idle than active minutes (an hour or more).
- `long-pause`: more than 60 paused minutes.

## 9. Error codes

`PROTOCOL_VERSION_UNSUPPORTED`, `FORBIDDEN_CAPABILITY`,
`CONSENT_REQUIRED`, `CONSENT_TOKEN_STALE`, `TRACKING_PAUSED`,
`NOT_REMOTE_RECORD`, `SAMPLE_OUTSIDE_CLOCKED_TIME`, `BATCH_EMPTY`,
`BATCH_TOO_LARGE`, `BATCH_NOT_IN_ORDER`, `BATCH_DUPLICATE_MINUTE`,
`MINUTE_NOT_WHOLE`, `CATEGORY_NOT_COLLECTED`, `ALREADY_PAUSED`,
`NOT_PAUSED`, `PAUSE_REASON_REQUIRED`, `RETENTION_OUT_OF_RANGE`
(`AGENT_ERROR_CODES`). The server-side names that already exist in
`packages/contract/src/errors-time.ts` keep their meaning.

## 10. The demo agent

The web demo's agent is labelled "Demo agent" on the page and in every
evidence row's data source. It is deterministic (a seeded generator from
the person, the date and the minute; no randomness without a seed) and
runs entirely in the browser's demo store. "Fill simulated history"
adds the five working days before the demo's date, as if consent had
been given then; a real agent sends nothing from before the person
agrees. Nothing is seeded into the default story.

## 11. Not decided here

Installers, signing and update channels for macOS and Windows; how the
operating system's idle signal is read on each platform; the server
endpoints for heartbeat and purge (today's routes are in
`packages/contract/src/routes-time-wfh*.ts`). No claim of compliance or
of any authority's acceptance is made by this protocol.
