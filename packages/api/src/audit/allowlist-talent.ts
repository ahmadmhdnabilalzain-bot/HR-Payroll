/**
 * Plan 10 audit keys: ids, counts, flags and closed words only. Never
 * a rating, answer, comment, reason, message, KPI value, skill level,
 * readiness, amount or survey answer (see talent/audit.ts). Shared
 * keys (`changed`, `count`, `status`, `kind`) are the earlier plans'.
 */
type Check = (v: unknown) => boolean;

export const TALENT_AUDIT_CHECKS: Record<string, Check> = {};
