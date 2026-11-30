import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack } from "./types";

function conv(value: ParamValue): RuleParam {
  return { value, status: "convention", source: sourceOf("ENGINE_CONVENTION") };
}

/** Staff chat limits: product conventions, not legal rules. */
const CHAT: Record<string, RuleParam> = {
  chatMaxMessageLength: conv(4000),
  chatRateLimitMessages: conv(20),
  chatRateLimitWindowSeconds: conv(30),
  chatEditWindowHours: conv(24),
  chatMinRetentionDays: conv(90),
  chatMaxRetentionDays: conv(3650),
  chatActiveNowMinutes: conv(6),
};

export const CHAT_PACKS: readonly RulePack[] = deepFreeze([{
  id: "engine-chat",
  version: "2026-11-30",
  effectiveFrom: "2026-11-30",
  effectiveTo: null,
  params: CHAT,
}]);
