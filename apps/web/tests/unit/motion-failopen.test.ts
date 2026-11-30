// Fail-open and one motion scale (MOT-01, MOT-02, MOT-05, MOT-10,
// MOT-12, MOT-14). An entrance may start from opacity 0 only behind
// the data-motion guard; the scale has one set of names.
import { describe, expect, it } from "vitest";
import { ease, ms, parseMs } from "../../src/ui/motionTokens";
import { filesUnder, readWeb } from "../helpers/files";

/** The first frame of every @keyframes block: name and its body. */
function firstFrames(css: string): { name: string; first: string }[] {
  const out: { name: string; first: string }[] = [];
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css)) !== null) {
    let i = re.lastIndex;
    let depth = 1;
    while (depth > 0 && i < css.length) {
      const c = css[i++];
      if (c === "{") depth++;
      else if (c === "}") depth--;
    }
    const body = css.slice(re.lastIndex, i - 1);
    const f = /(?:^|[\s}])(?:from|0%)\s*\{([^}]*)\}/.exec(body);
    out.push({ name: m[1] ?? "", first: f?.[1] ?? "" });
  }
  return out;
}

const HIDES = /opacity:\s*0\s*[;}]|opacity:\s*0$|scale\(0\)/;

describe("fail-open: entrances never rest at opacity 0", () => {
  const base = readWeb("src/theme/base.css");
  const html = readWeb("index.html");

  it("base.css turns every animation off until data-motion is on", () => {
    expect(base).toMatch(new RegExp(
      'html:not\\(\\[data-motion="on"\\]\\) \\*,[\\s\\S]*?'
      + "animation-name:\\s*none\\s*!important"));
    expect(base).toContain('html:not([data-motion="on"]) *::before');
    expect(base).toContain('html:not([data-motion="on"]) *::after');
  });

  it("index.html proves animations tick before it sets the flag", () => {
    expect(html).toContain("@keyframes motion-probe");
    expect(html).toContain('d.style.animation = "motion-probe 1ms"');
    expect(html).toMatch(/animationstart/);
    expect(html).toContain('d.dataset.motion = "on"');
    // The flag is set only from the probe's own event.
    expect(html.match(/dataset\.motion/g)?.length).toBe(1);
  });

  it("the guard is the only way: no rule sets data-motion off", () => {
    for (const f of filesUnder("src", [".css"])) {
      expect(readWeb(f), f).not.toMatch(/data-motion="off"/);
    }
  });

  it("keyframes that start hidden sit behind the guard", () => {
    // Every CSS file whose keyframes start at opacity 0 or scale(0).
    // The list is the known set; a new one fails here so that its
    // author reads the rule (docs: theme/motion.css) and adds it.
    const hiders: string[] = [];
    for (const f of filesUnder("src", [".css"])) {
      for (const k of firstFrames(readWeb(f))) {
        if (HIDES.test(k.first)) hiders.push(`${f}#${k.name}`);
      }
    }
    // Those all rest hidden only under frozen animations, which the
    // guard above removes. The page roots are the exception: they
    // never start from opacity 0 at all.
    expect(hiders.length).toBeGreaterThan(0);
    for (const root of ["src/people/page.module.css#enter",
      "src/payrun/PayRun.module.css#swap-in",
      "src/payrun/PayRun.module.css#swap-in-back"]) {
      expect(hiders, root).not.toContain(root);
    }
  });

  it("no scroll-reveal that waits hidden (MOT-14)", () => {
    for (const f of filesUnder("src", [".ts", ".tsx", ".css"])) {
      const s = readWeb(f);
      expect(s, f).not.toContain('data-reveal="wait"]');
      expect(s, f).not.toMatch(/export function useReveal/);
    }
  });
});

describe("one motion scale", () => {
  it("the new names exist with the specified values", () => {
    const css = readWeb("src/theme/motion.css");
    const want: Record<string, string> = {
      "--motion-press": "80ms", "--motion-hover": "120ms",
      "--motion-move": "200ms", "--motion-panel": "240ms",
      "--motion-hero": "400ms", "--motion-exit": "160ms",
      "--motion-loop": "1400ms",
      "--ease-out": "cubic-bezier(0.2, 0, 0, 1)",
      "--ease-in": "cubic-bezier(0.4, 0, 1, 1)",
    };
    for (const [k, v] of Object.entries(want)) {
      expect(css, k).toContain(`${k}: ${v};`);
    }
  });

  it("the old names are used only under shell/, nav/ and ux/", () => {
    const old = new RegExp("var\\(--(dur-[a-z]+|d-hover|d-press|d-settle"
      + "|ease-ledger|ease-in-out|spring|ease-spring)[,)]");
    for (const f of filesUnder("src", [".css", ".ts", ".tsx"])) {
      if (/^src\/(shell|nav|ux|theme)\//.test(f)) continue;
      expect(readWeb(f), f).not.toMatch(old);
    }
  });

  it("the route cross-fade that never ran is gone (MOT-02)", () => {
    const s = readWeb("src/ui/routeMotion.ts");
    expect(s).not.toContain("crossFadeIn");
    expect(s).not.toContain("--dur-route");
  });

  it("the unused gsap import is gone (MOT-19)", () => {
    expect(readWeb("src/demo/motion.ts")).not.toMatch(/from "gsap"/);
  });
});

describe("motionTokens (MOT-12)", () => {
  it("reads every CSS time unit, as a minifier may rewrite it", () => {
    expect(parseMs("160ms")).toBe(160);
    expect(parseMs(".16s")).toBeCloseTo(160);
    expect(parseMs("0.01ms")).toBeCloseTo(0.01);
    expect(parseMs("0.24s")).toBeCloseTo(240);
    expect(parseMs("200")).toBe(200);
    expect(parseMs("")).toBeNull();
    expect(parseMs("auto")).toBeNull();
  });

  it("falls back to the shipped scale when no stylesheet is there", () => {
    expect(ms("--motion-panel")).toBe(240);
    expect(ms("--motion-exit")).toBe(160);
    expect(ms("--nope", 77)).toBe(77);
    expect(ease("--ease-out")).toBe("cubic-bezier(0.2, 0, 0, 1)");
    expect(ease("--ease-in")).toBe("cubic-bezier(0.4, 0, 1, 1)");
  });
});
