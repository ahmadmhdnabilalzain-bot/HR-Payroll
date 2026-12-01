/**
 * The four talent extras (LEDGER 24dm) are ON in the master; a client
 * copy may switch one off. The navigation registry has no state in
 * hand (its functions take only a role), so the switch slice writes
 * the current switches
 * here whenever they change, and `talentAreaOn` reads them. Writing the
 * same value twice is harmless, so a reducer that runs twice does no
 * harm (the same pattern as intel/workforce/flags.ts).
 */
export type TalentId = "assess" | "verify" | "succession" | "payprop" |
  "devplan";

export const TALENT_IDS: readonly TalentId[] = ["assess", "verify",
  "succession", "payprop", "devplan"];

export type TalentOn = Record<TalentId, boolean>;

/** Starting state of the switches. Owner ruling 24dm keeps the first
 * three on in the master. The controller brief of 1 Dec 2026 puts the
 * succession and development plan features behind switches that are
 * OFF by default, so they show only once HR or the GM turns them on. */
export const TALENT_OFF: TalentOn = { assess: true, verify: true,
  succession: false, payprop: true, devplan: false };

let current: TalentOn = { ...TALENT_OFF };

export function mirrorTalent(on: TalentOn): void {
  current = { ...on };
}

/** Area ids start with their feature id and a dot: "succession.map". */
export function talentAreaOn(areaId: string): boolean {
  const id = areaId.split(".", 1)[0] as TalentId;
  return !TALENT_IDS.includes(id) || current[id];
}

export const talentOn = (id: TalentId): boolean => current[id];

/** Tests: back to everything off. */
export function resetTalent(): void {
  current = { ...TALENT_OFF };
}
