import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DemoSmsConnector } from "../src/security/sms-connector";

/**
 * The plain-text sign-in codes are test-only (G). The demo connector keeps
 * no text, and no source file under src names the outbox helpers: a route
 * can never expose a code. The recording connector lives under tests.
 */
const SRC = fileURLToPath(new URL("../src", import.meta.url));
const FORBIDDEN = [/\blastCodeFor\b/, /\bsignInDemoOutbox\b/,
  /\bRecordingSmsConnector\b/, /\bsms\.outbox\(/];

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return filesUnder(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

function namesOf(files: string[]): string[] {
  return files.filter((file) => {
    const text = readFileSync(file, "utf8");
    return FORBIDDEN.some((re) => re.test(text));
  });
}

describe("the plain-text outbox is test-only (G)", () => {
  it("no route file names the outbox helpers", () => {
    const routes = filesUnder(join(SRC, "routes"));
    expect(routes.length).toBeGreaterThan(0);
    expect(namesOf(routes)).toEqual([]);
  });

  it("no production module names them", () => {
    expect(namesOf(filesUnder(SRC))).toEqual([]);
  });

  it("the demo connector keeps no text", async () => {
    const demo = new DemoSmsConnector();
    await demo.send("+971501000999", "Your sign-in code is 123456.");
    expect("outbox" in demo).toBe(false);
    expect("lastCodeFor" in demo).toBe(false);
  });
});
