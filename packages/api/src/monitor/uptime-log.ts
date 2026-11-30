import type { UptimeCheck } from "@payroll/monitor";

/**
 * The uptime record this process keeps: every answer of `/healthz` and
 * `/readyz`, newest last, at most `cap` of them (older ones roll off).
 * It holds no company data, only the time, the probe and up or down.
 * It lives in memory, so a restart starts it again; the external
 * monitor that calls the probes (24al) keeps the long history.
 */
export interface UptimeLog {
  record(c: UptimeCheck): void;
  checks(): UptimeCheck[];
}

export function uptimeLog(cap = 1440): UptimeLog {
  const ring: UptimeCheck[] = [];
  return {
    record(c) {
      ring.push({ ...c });
      if (ring.length > cap) ring.splice(0, ring.length - cap);
    },
    checks: () => ring.map((c) => ({ ...c })),
  };
}
