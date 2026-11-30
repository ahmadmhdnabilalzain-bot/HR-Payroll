/**
 * The uptime record: each check of `/healthz` or `/readyz` (up or
 * down), the current status, the share of checks that were up and the
 * down periods. Pure; the server keeps the checks, the web demo seeds
 * fictional ones.
 */
export interface UptimeCheck {
  at: string;
  target: "healthz" | "readyz";
  ok: boolean;
}

export interface Incident {
  from: string;
  /** The first check that was up again; null while still down. */
  to: string | null;
  checks: number;
}

export interface UptimeSummary {
  status: "up" | "down" | "unknown";
  lastCheck: string | null;
  checks: number;
  upChecks: number;
  /** One decimal, from whole numbers ("99.5"); "" with no checks. */
  upPercent: string;
  incidents: Incident[];
  /** The newest checks, newest first. */
  history: UptimeCheck[];
}

/** Per mille, rounded down, written with one decimal. */
export function percentText(part: number, whole: number): string {
  if (whole <= 0) return "";
  const pm = Math.floor((part * 1000) / whole);
  return `${Math.floor(pm / 10)}.${pm % 10}`;
}

/** The summary of `checks` (any order), keeping `keep` in history. */
export function uptimeSummary(checks: readonly UptimeCheck[],
  keep = 50): UptimeSummary {
  const all = [...checks].sort((a, b) =>
    Date.parse(a.at) - Date.parse(b.at));
  const incidents: Incident[] = [];
  let open: Incident | null = null;
  for (const c of all) {
    if (!c.ok) {
      if (open === null) {
        open = { from: c.at, to: null, checks: 0 };
        incidents.push(open);
      }
      open.checks += 1;
    } else if (open !== null) {
      open.to = c.at;
      open = null;
    }
  }
  const last = all[all.length - 1];
  const up = all.filter((c) => c.ok).length;
  return { status: last === undefined ? "unknown" : last.ok ? "up"
    : "down", lastCheck: last?.at ?? null, checks: all.length,
  upChecks: up, upPercent: percentText(up, all.length),
  incidents: incidents.reverse(),
  history: all.slice(-keep).reverse() };
}
