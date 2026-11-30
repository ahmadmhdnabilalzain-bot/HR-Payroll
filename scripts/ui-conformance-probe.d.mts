export const CHECKS: { id: string; label: string }[];
export interface ProbeResult {
  checks: Record<string, boolean | null>;
  detail: Record<string, string[]>;
}
export function probe(): ProbeResult;
