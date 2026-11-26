import { mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  cli,
  CONSENT_MESSAGE,
  runEval,
} from "../src/meetings/asr-eval-cli";
import type { Transcriber } from "../src/meetings/ports";

const SECRET_REF = "zircon budget meeting tomorrow";

/** Answers "zircon budget meeting" for every file. */
const fake: Transcriber = { id: "fake", configured: true,
  transcribe: async () => ({ status: "ok", segments: [{ startMs: 0,
    endMs: 1, speakerLabel: null, text: "zircon budget meeting",
    language: "en" }] }) };

function dir(files: Record<string, string>): string {
  const d = mkdtempSync(join(tmpdir(), "asr-"));
  for (const [n, t] of Object.entries(files)) writeFileSync(join(d, n), t);
  return d;
}

describe("ASR evaluation harness", () => {
  it("rows and totals, never the reference text", async () => {
    const d = dir({ "a.ogg": "x", "a.ref.txt": SECRET_REF,
      "gulf-b.wav": "y", "gulf-b.ref.txt": "نرسل report بكرة" });
    const before = readdirSync(d).sort();
    const lines: string[] = [];
    expect(await runEval(d, fake, (l) => lines.push(l))).toBe(0);
    expect(lines.length).toBe(4);
    expect(lines[1]).toMatch(/^a, 4, 25\.0%, /);
    expect(lines[2]).toMatch(/^gulf-b, 3, .*, true$/);
    expect(lines[3]).toMatch(/^overall WER .*; code-switched .*; gulf- /);
    expect(lines.join("\n")).not.toContain("tomorrow");
    expect(lines.join("\n")).not.toContain("zircon");
    expect(readdirSync(d).sort()).toEqual(before);
  });
  it("refuses to run without --consent-confirmed (exit 2)", async () => {
    const lines: string[] = [];
    expect(await cli(["--dir", "/nowhere"], { WHISPER_URL: "https://a" },
      (l) => lines.push(l), () => fake)).toBe(2);
    expect(lines).toEqual([CONSENT_MESSAGE]);
  });
  it("a file without a reference exits 1", async () => {
    const d = dir({ "c.m4a": "z" });
    const code = await cli(["--dir", d, "--consent-confirmed"],
      { WHISPER_URL: "https://asr.example.test" }, () => undefined,
      () => fake);
    expect(code).toBe(1);
  });
});
