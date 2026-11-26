/**
 * `pnpm meetings:asr-eval -- --dir <dir> --provider whisper-self-hosted
 * --consent-confirmed` (Ruling 19). Reads every `<name>.ogg|.wav|.m4a`
 * with a sibling `<name>.ref.txt`, runs the transcriber and prints one
 * row per file and the totals. Writes nothing and never prints
 * transcript or reference text. A shell entry (reads argv and env).
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { nodeHttpClient } from "../channels/http-node";
import { whisperHttpTranscriber } from "./adapters/whisper-http";
import type { Transcriber } from "./ports";
import {
  characterErrorRate,
  isCodeSwitched,
  normalizeForWer,
  wordErrorRate,
} from "./wer";

const AUDIO = /^(.+)\.(ogg|wav|m4a)$/;
const TYPE: Record<string, string> = { ogg: "audio/ogg", wav: "audio/wav",
  m4a: "audio/mp4" };
export const CONSENT_MESSAGE = "Use only recordings whose speakers " +
  "agreed to this test.";

interface Row { name: string; refWords: number; errors: number;
  wer: number; cer: number; codeSwitched: boolean }

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

function total(rows: Row[], f: (r: Row) => boolean): string {
  const sel = rows.filter(f);
  const words = sel.reduce((n, r) => n + r.refWords, 0);
  return words === 0 ? "n/a"
    : pct(sel.reduce((n, r) => n + r.errors, 0) / words);
}

async function one(dir: string, file: string, name: string, ext: string,
  t: Transcriber): Promise<Row | null> {
  let ref: string;
  try {
    ref = await readFile(join(dir, `${name}.ref.txt`), "utf8");
  } catch {
    return null;
  }
  const bytes = new Uint8Array(await readFile(join(dir, file)));
  const r = await t.transcribe({ bytes, contentType: TYPE[ext]!,
    languageHints: ["ar-AE", "en"] });
  const hyp = r.status === "ok" ? r.segments.map((s) => s.text).join(" ")
    : "";
  const w = wordErrorRate(ref, hyp);
  return { name, refWords: normalizeForWer(ref).length,
    errors: Math.round(w.wer * w.refWords), wer: w.wer,
    cer: characterErrorRate(ref, hyp), codeSwitched: isCodeSwitched(ref) };
}

/** Exit code: 0 done, 1 a file has no reference. */
export async function runEval(dir: string, t: Transcriber,
  out: (line: string) => void): Promise<number> {
  const files = (await readdir(dir)).filter((f) => AUDIO.test(f)).sort();
  const rows: Row[] = [];
  out("name, refWords, WER, CER, codeSwitched");
  for (const f of files) {
    const [, name, ext] = AUDIO.exec(f)!;
    const row = await one(dir, f, name!, ext!, t);
    if (row === null) {
      out(`${name}: no reference file ${name}.ref.txt`);
      return 1;
    }
    rows.push(row);
    out(`${row.name}, ${row.refWords}, ${pct(row.wer)}, ${pct(row.cer)}, ` +
      `${row.codeSwitched}`);
  }
  out(`overall WER ${total(rows, () => true)}; code-switched ` +
    `${total(rows, (r) => r.codeSwitched)}; gulf- ` +
    `${total(rows, (r) => r.name.startsWith("gulf-"))}`);
  return 0;
}

function arg(argv: string[], name: string): string | null {
  const i = argv.indexOf(name);
  return i === -1 ? null : argv[i + 1] ?? null;
}

/** Exit code 2 without --consent-confirmed (nothing is read). */
export async function cli(argv: string[], env: Record<string,
  string | undefined>, out: (l: string) => void,
  make: (url: string) => Transcriber = (url) =>
    whisperHttpTranscriber({ url }, nodeHttpClient())): Promise<number> {
  if (!argv.includes("--consent-confirmed")) {
    out(CONSENT_MESSAGE);
    return 2;
  }
  const dir = arg(argv, "--dir");
  const provider = arg(argv, "--provider") ?? "whisper-self-hosted";
  const url = env.WHISPER_URL ?? "";
  if (dir === null || provider !== "whisper-self-hosted" || url === "") {
    out("Usage: --dir <dir> --provider whisper-self-hosted " +
      "--consent-confirmed (WHISPER_URL set)");
    return 2;
  }
  return runEval(dir, make(url), out);
}

if (process.argv[1]?.endsWith("asr-eval-cli.ts")) {
  cli(process.argv.slice(2), process.env,
    (l) => process.stdout.write(`${l}\n`))
    .then((code) => process.exit(code));
}
