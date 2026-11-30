import type {
  DeliveryStatus,
  MessageChannelDescription,
  MessageIntent,
  MessagingChannel,
  Prepared,
  PrepareResult,
  SendRecord,
} from "../port";
import { KINDS, TOOLS, buildCard, type CardKind, type PendingDecision,
  type Tool } from "./cards";

/**
 * The demo webhook: the messaging channel behind the chat cards. It is
 * simulated: nothing leaves the browser, there is no URL and no secret,
 * and a target is only a name such as `finance-team`. A target that
 * starts with `unreachable-` fails, so the failure path can be shown.
 */
export const NAME_RE = /^[a-z0-9][a-z0-9_-]{1,39}$/;

/** Null when the name is fine, else a reason code. */
export function checkTarget(raw: string): string | null {
  const t = raw.trim().toLowerCase();
  if (t === "") return "target-empty";
  if (t.includes("://") || t.includes("hooks.")) return "target-secret";
  return NAME_RE.test(t) ? null : "target-name";
}

const ref = (seq: number): string => `CARD-${String(seq).padStart(4, "0")}`;

/** The intent for a card: the decision's fields travel as strings. */
export function intentOf(tool: Tool, target: string,
  d: PendingDecision | null, seq: number): MessageIntent {
  return { kind: `${tool}-${d === null ? "test" : "decision"}`,
    to: target, language: "en", seq,
    params: d === null ? {} : { id: d.id, decisionKind: d.kind,
      requesterEn: d.requester.en, requesterAr: d.requester.ar,
      titleEn: d.title.en, titleAr: d.title.ar, due: d.due,
      path: d.path } };
}

function decisionOf(p: MessageIntent["params"]): PendingDecision | null {
  const kind = p["decisionKind"] as CardKind | undefined;
  if (kind === undefined || !KINDS.includes(kind)) return null;
  return { id: p["id"] ?? "", kind, due: p["due"] ?? "",
    path: p["path"] ?? "#/",
    requester: { en: p["requesterEn"] ?? "", ar: p["requesterAr"] ?? "" },
    title: { en: p["titleEn"] ?? "", ar: p["titleAr"] ?? "" } };
}

export function demoWebhook(): MessagingChannel {
  return {
    describe(): MessageChannelDescription {
      return { id: "demo-webhook", simulated: true,
        labelKey: "Demo webhook", helpKey: "Nothing is posted to a real " +
          "Teams or Slack workspace." };
    },
    prepare(i: MessageIntent): PrepareResult {
      const [tool, what] = i.kind.split("-") as [Tool, string];
      if (!TOOLS.includes(tool)) return { ok: false, code: "tool" };
      if (what !== "test" && what !== "decision") {
        return { ok: false, code: "kind" };
      }
      const bad = checkTarget(i.to);
      if (bad !== null) return { ok: false, code: bad };
      const d = what === "test" ? null : decisionOf(i.params);
      if (what === "decision" && d === null) {
        return { ok: false, code: "decision" };
      }
      const body = (l: "en" | "ar") =>
        JSON.stringify(buildCard(tool, d, l), null, 2);
      return { ok: true, prepared: { kind: i.kind,
        to: i.to.trim().toLowerCase(),
        subject: { en: `${tool} card`, ar: `${tool} card` },
        body: { en: body("en"), ar: body("ar") },
        reference: ref(i.seq) } };
    },
    send(p: Prepared): SendRecord {
      return { reference: p.reference, state: "queued",
        channel: "demo-webhook", simulated: true };
    },
    status(r: SendRecord, p: Prepared): DeliveryStatus {
      return p.to.startsWith("unreachable-")
        ? { reference: r.reference, state: "failed",
          reason: "demo-unreachable" }
        : { reference: r.reference, state: "delivered",
          reason: "demo-delivered" };
    },
  };
}
