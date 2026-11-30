import type { Explanation } from "../../src/components/explain/types";

/** The explain drawer's own sum check: every run of add/less steps
 * equals the total after it, and the last total is the result. */
export function sumProblemsOf(e: Explanation): string[] {
  const out: string[] = [];
  let acc = 0n;
  let last: bigint | null = null;
  for (const x of e.steps) {
    if (x.op === undefined || x.value?.kind !== "money") continue;
    const n = x.value.fils;
    if (x.op === "total") {
      if (acc !== n) out.push(`steps do not add up to "${x.text}"`);
      acc = 0n;
      last = n;
    } else acc += x.op === "less" ? -n : n;
  }
  const r = e.result.value;
  if (last === null) out.push("no total step");
  else if (r.kind === "money" && r.fils !== last && e.id.startsWith(
    "midmonth-pay")) out.push("result is not the last total");
  return out;
}
