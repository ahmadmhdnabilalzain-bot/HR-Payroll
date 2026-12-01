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
  "devplan" | "succext";

export const TALENT_IDS: readonly TalentId[] = ["assess", "verify",
  "succession", "payprop", "devplan", "succext"];

export type TalentOn = Record<TalentId, boolean>;

/** Starting state of the switches. Owner ruling 24dm: the master has
 * these on. Succession was live on the candidate, so it stays on. The
 * development plans feature is new and starts OFF, so it shows only
 * once HR or the GM turns it on (controller brief, 1 Dec 2026). The
 * succession and pool extras (succext) are new too and start OFF: with
 * them off, the succession pages read exactly as they did before. */
export const TALENT_OFF: TalentOn = { assess: true, verify: true,
  succession: true, payprop: true, devplan: false, succext: false };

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
