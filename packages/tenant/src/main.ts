import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { runCli, type Io } from "./cli";
import { moduleIdsIn } from "./modules-scan";

/**
 * The real input and output of the pack command line:
 *   pnpm tenant <command> ...        (see cli.ts)
 */
const nodeIo: Io = {
  read: (p) => (existsSync(p) ? readFileSync(p, "utf8") : null),
  writeNew: (p, text) => {
    if (existsSync(p)) return false;
    writeFileSync(p, text, { flag: "wx" });
    return true;
  },
  today: () => new Date().toISOString().slice(0, 10),
  moduleIds: () => moduleIdsIn(process.cwd()),
};

const r = runCli(process.argv.slice(2), nodeIo);
if (r.code === 0) console.log(r.out);
else console.error(r.out);
process.exitCode = r.code;
