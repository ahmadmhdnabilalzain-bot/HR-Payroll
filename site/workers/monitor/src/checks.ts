import { LATE, within } from "../../../src/lib/within";

export interface CheckResult {
  name: string;
  ok: boolean;
  /** Short and free of page content: a status or "timeout". */
  detail: string;
}

const SITE = "https://mubinflow.ae";
/** Every request gets this long, then counts as a failure. */
const CHECK_TIMEOUT_MS = 10_000;

/** A post with no consent: the form must refuse it with 422 and send nothing. */
const NO_CONSENT = {
  name: "Monitor",
  email: "monitor@example.invalid",
  message: "Uptime check, no consent given.",
  subject: "other",
  consent: false,
};

/** The three checks, run one after another (each has its own timeout). */
export async function runChecks(
  fetchFn: typeof fetch,
  site = SITE,
  timeoutMs = CHECK_TIMEOUT_MS,
): Promise<CheckResult[]> {
  return [
    await check("home", fetchFn, `${site}/`, {}, timeoutMs, async (res) =>
      res.status === 200 ? titleOk(await res.text()) : `status ${res.status}`,
    ),
    await check("arabic", fetchFn, `${site}/ar/`, {}, timeoutMs, (res) =>
      res.status === 200 ? null : `status ${res.status}`,
    ),
    await check(
      "form",
      fetchFn,
      `${site}/api/contact`,
      {
        method: "POST",
        headers: { "content-type": "application/json", origin: site },
        body: JSON.stringify(NO_CONSENT),
      },
      timeoutMs,
      (res) => (res.status === 422 ? null : `status ${res.status}`),
    ),
  ];
}

/** The page title must name the product; a generic error page does not. */
function titleOk(html: string): string | null {
  return /<title>[^<]*MubinFlow/.test(html) ? null : "title missing";
}

async function check(
  name: string,
  fetchFn: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
  verdict: (res: Response) => string | null | Promise<string | null>,
): Promise<CheckResult> {
  try {
    const abort = new AbortController();
    const problem = await within(
      fetchFn(url, { ...init, signal: abort.signal, redirect: "manual" }).then(verdict),
      timeoutMs,
    );
    if (problem === LATE) {
      abort.abort();
      return { name, ok: false, detail: "timeout" };
    }
    return problem === null ? { name, ok: true, detail: "ok" } : { name, ok: false, detail: problem };
  } catch {
    return { name, ok: false, detail: "unreachable" };
  }
}
