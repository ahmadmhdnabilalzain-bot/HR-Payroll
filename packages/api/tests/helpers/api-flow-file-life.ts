import type { Hitter } from "./api-flow";

/**
 * The pay file's life (spec 10.1) on the run the flow already sent: the
 * run's maker issues (the second owner signed it off), results are
 * recorded, the statement is matched, and the second owner closes it.
 */
export async function fileLifeFlow(hit: Hitter, owner: string,
  owner2: string, c: string, id: string): Promise<void> {
  await hit("getFileLife", owner, c, { id });
  await hit("issueFile", owner, c, { id });
  const res = await hit("recordFileResult", owner, c, { id }, {});
  await hit("reconcileFile", owner, c, { id },
    { statementDebit: res.body.results?.paid ?? "0.01" });
  await hit("closeFile", owner2, c, { id });
}
