import { ApiError } from "../http/errors";
import type { MediaOutcome } from "./ports";

/** The API error for a provider outcome that is not `ok`, or null. */
export function mediaError(o: MediaOutcome | { status: "ok";
  [k: string]: unknown }): ApiError | null {
  if (o.status === "ok") return null;
  if (o.status === "not-configured") {
    return new ApiError("MEETING_PROVIDER_NOT_CONFIGURED", undefined,
      { provider: "media" });
  }
  return new ApiError("MEDIA_PROVIDER_FAILED");
}

/** Throws the outcome's error (a call that must succeed). */
export function mustOk(o: MediaOutcome): void {
  const e = mediaError(o);
  if (e !== null) throw e;
}
