import { CHAT_PACKS } from "../rules/chat-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue } from "../rules/types";

export type ChatParams = {
  maxMessageLength: number;
  rateLimitMessages: number;
  rateLimitWindowSeconds: number;
  editWindowHours: number;
  minRetentionDays: number;
  maxRetentionDays: number;
  activeNowMinutes: number;
};

export function chatParams(
  onDate: string,
  overrides?: Record<string, ParamValue>,
): ChatParams {
  const pack = selectPack(CHAT_PACKS, onDate);
  const n = (k: string): number =>
    Number(requireParam(pack, k, overrides).value);
  return {
    maxMessageLength: n("chatMaxMessageLength"),
    rateLimitMessages: n("chatRateLimitMessages"),
    rateLimitWindowSeconds: n("chatRateLimitWindowSeconds"),
    editWindowHours: n("chatEditWindowHours"),
    minRetentionDays: n("chatMinRetentionDays"),
    maxRetentionDays: n("chatMaxRetentionDays"),
    activeNowMinutes: n("chatActiveNowMinutes"),
  };
}
