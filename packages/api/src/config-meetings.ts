type Env = Record<string, string | undefined>;

/** Plan 14 provider groups (null: not set). All or nothing per group. */
export interface MeetingConfig {
  /**
   * The written telecom clearance reference (Ruling 1). Set by the
   * owner after counsel or the regulator confirms in writing;
   * engineering never sets it.
   */
  clearanceRef: string | null;
  livekit: { url: string; apiKey: string; apiSecret: string;
    egressDir: string } | null;
  whisper: { url: string } | null;
}

const GROUPS = {
  MEETINGS_LAUNCH: ["MEETINGS_TDRA_CLEARANCE_REF"],
  LIVEKIT: ["LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET",
    "LIVEKIT_EGRESS_DIR"],
  WHISPER: ["WHISPER_URL"],
} as const;

function group(env: Env, name: keyof typeof GROUPS): string[] | null {
  const names = GROUPS[name];
  const set = names.filter((n) => (env[n] ?? "") !== "");
  if (set.length === 0) return null;
  if (set.length < names.length) {
    const missing = names.filter((n) => !set.includes(n));
    throw new Error(`${name} settings are incomplete: ${missing.join(", ")}`);
  }
  return names.map((n) => env[n]!);
}

function https(name: string, v: string): string {
  let ok = false;
  try {
    ok = new URL(v).protocol === "https:";
  } catch {
    ok = false;
  }
  if (!ok) throw new Error(`${name} must be an https URL`);
  return v.replace(/\/+$/, "");
}

/** Pure: reads only the given environment. */
export function loadMeetingConfig(env: Env): MeetingConfig {
  const launch = group(env, "MEETINGS_LAUNCH");
  const lk = group(env, "LIVEKIT");
  const wh = group(env, "WHISPER");
  if (lk !== null && lk[2]!.length < 32) {
    throw new Error("LIVEKIT_API_SECRET must be at least 32 characters");
  }
  if (lk !== null && !lk[3]!.startsWith("/")) {
    throw new Error("LIVEKIT_EGRESS_DIR must be an absolute path");
  }
  return {
    clearanceRef: launch && launch[0]!,
    livekit: lk && { url: https("LIVEKIT_URL", lk[0]!), apiKey: lk[1]!,
      apiSecret: lk[2]!, egressDir: lk[3]! },
    whisper: wh && { url: https("WHISPER_URL", wh[0]!) },
  };
}
