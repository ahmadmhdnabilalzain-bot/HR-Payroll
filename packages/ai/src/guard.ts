import type { AiAuditRecord, AiLine, AiRecordRef, AiResponse, AiSettings,
  GuardCode, GuardReport, Lang, ProviderAnswer, ProviderInfo, Seat }
  from "./types";
import type { ProviderRegistry } from "./registry";
import { MONEY_MASK, maskAmountsText } from "./mask";
import { MAX_QUESTION_LENGTH, emptyCounts, redact, redactIdentifiers }
  from "./redact";
import { auditRecordOf } from "./audit";

export interface GuardDeps {
  providers: ProviderRegistry;
  settings: AiSettings;
  /** ISO date of the demo's today (passed in: no clock here). */
  on: string;
  audit?(r: AiAuditRecord): void;
}

export interface GuardInput {
  requestId: string;
  seat: Seat;
  lang: Lang;
  question: string;
  hideAmounts: boolean;
}

const NEUTRAL = { en: "Assistant", ar: "المساعد" };

function stop(deps: GuardDeps, input: GuardInput, code: GuardCode,
  known?: ProviderInfo): AiResponse {
  const guard: GuardReport = { seat: input.seat,
    switchOn: deps.settings.enabled, redactions: emptyCounts(),
    redactionTotal: 0, masked: false, payBlocked: false };
  return { requestId: input.requestId, path: { kind: "guard", code },
    lines: [], records: [], steps: [], nearest: [],
    provider: known ? { ...known } : { id: deps.settings.providerId,
      label: { ...NEUTRAL }, kind: "demo", calls: "none" }, guard };
}

function finish(deps: GuardDeps, res: AiResponse): AiResponse {
  try { deps.audit?.(auditRecordOf(res, deps.on)); } catch { /* ignore */ }
  return res;
}

interface Filter { masked: boolean; paid: boolean; ids: number }

/** Mask amounts (when asked) then take identifiers out of one text. */
function clean(t: string, strip: boolean, f: Filter): string {
  let s = t;
  if (strip) {
    const m = maskAmountsText(s);
    if (m !== s) { f.masked = true; f.paid = true; s = m; }
  }
  const r = redactIdentifiers(s);
  f.ids += r.total;
  return r.text;
}

function filterAnswer(a: ProviderAnswer, strip: boolean, f: Filter)
  : ProviderAnswer {
  const lines: AiLine[] = a.lines.map((l): AiLine => {
    if (l.kind === "money") {
      if (strip) {
        f.masked = true;
        f.paid = true;
        return { kind: "text",
          text: `${clean(l.label, true, f)}: ${MONEY_MASK}` };
      }
      return { kind: "money", label: clean(l.label, false, f),
        fils: l.fils };
    }
    return { kind: "text", text: clean(l.text, strip, f) };
  });
  const records: AiRecordRef[] = a.records.map((r) => {
    const out: AiRecordRef = { label: clean(r.label, strip, f),
      href: r.href };
    if (r.detail !== undefined) out.detail = clean(r.detail, strip, f);
    return out;
  });
  return { path: a.path, lines, records,
    steps: a.steps.map((s) => clean(s, strip, f)),
    nearest: [...a.nearest] };
}

/** The whole pipeline: switch, shape, redact, call, post-filter, audit. */
export async function runGuarded(deps: GuardDeps, input: GuardInput)
  : Promise<AiResponse> {
  const { settings } = deps;
  if (!settings.enabled) {
    return finish(deps, stop(deps, input, "switched-off"));
  }
  const q = typeof input.question === "string" ? input.question : "";
  if (q.trim().length === 0) return finish(deps, stop(deps, input, "empty"));
  if (q.length > MAX_QUESTION_LENGTH) {
    return finish(deps, stop(deps, input, "too-long"));
  }
  const provider = deps.providers.get(settings.providerId);
  if (!provider) {
    return finish(deps, stop(deps, input, "unknown-provider"));
  }
  const red = redact(q);
  const strip = input.hideAmounts || input.seat === "it";
  let answer: ProviderAnswer;
  try {
    answer = await provider.answer({ requestId: input.requestId,
      seat: input.seat, lang: input.lang, prompt: red.text,
      hideAmounts: strip });
  } catch {
    return finish(deps, stop(deps, input, "provider-failed",
      provider.info));
  }
  const f: Filter = { masked: false, paid: false, ids: 0 };
  let out: ProviderAnswer;
  try {
    out = filterAnswer(answer, strip, f);
  } catch {
    return finish(deps, stop(deps, input, "provider-failed",
      provider.info));
  }
  const guard: GuardReport = { seat: input.seat, switchOn: true,
    redactions: red.counts, redactionTotal: red.total + f.ids,
    masked: f.masked, payBlocked: input.seat === "it" && f.paid };
  return finish(deps, { ...out, requestId: input.requestId,
    provider: { ...provider.info }, guard });
}
