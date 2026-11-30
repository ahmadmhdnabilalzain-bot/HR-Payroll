import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT, INK, PAPER, easeInOut, easeOut, easeUI, prog } from "../theme";
import { Amt } from "../lib/anim";
import { Grid, KWords, MBlurDef, Vignette, camBlur, camStyle, clamp01, mix, sp } from "../lib/fx";
import { useCx } from "../lib/scene";
import { CHAIN2, PAY, PEOPLE, chain2Cam, off } from "../lib/cam2";
import { HomeScreen } from "../ui/home";
import { PayRunScreen, PeopleScreen } from "../ui/screens";

const P = PAPER;
const SHADOW = "0 40px 90px rgba(21,20,15,0.16), 0 8px 24px rgba(21,20,15,0.08)";

const Frame: React.FC<{ x: number; y: number; w: number; h: number; show: boolean; children: React.ReactNode }> = ({ x, y, w, h, show, children }) =>
  show ? <div style={{ position: "absolute", left: x, top: y, width: w, height: h, boxShadow: SHADOW, border: `1px solid ${P.line}`, background: P.bg }}>{children}</div> : null;

/** Chain 2: Home, People and the Pay run share one world and one camera (S06..S08). The Home hero is the film's Hero figure. */
export const S06: React.FC = () => {
  const c6 = useCx("S06"), c7 = useCx("S07"), c8 = useCx("S08");
  const f = c6.f;
  const o7 = off("S07"), o8 = off("S08"), o9 = off("S09") ;
  const cam = chain2Cam(f);
  const { bx, by } = camBlur(CHAIN2, f, 0.3);
  const mb = bx + by > 0.8;
  const near = (a: number, b: number) => f > a - 80 && f < b + 80;
  // S07 tab logic
  const t2 = o7 + c7.start(2);
  const tab = 2 * prog(f, t2, 16, easeUI) + prog(f, t2 + Math.round(c7.dur(2) * 0.62), 16, easeUI);
  const ti = f < t2 + 8 ? 0 : f < t2 + Math.round(c7.dur(2) * 0.62) + 8 ? 2 : 3;
  // S06 closing beat: type over a defocused plate
  const s6 = c6.start(2), plate = prog(f, s6 + 4, 24, easeInOut);
  const held = o8 + c8.start(4);
  const plate8 = prog(f, held - 10, 24, easeInOut) * (1 - prog(f, o8 + c8.end(4) + 14, 16, easeInOut));
  // out: the plane dissolves into the S09 chain
  const out = prog(f, o9 + 2, 24, easeInOut);
  const gx = -cam.x * cam.s * 0.3, gy = -cam.y * cam.s * 0.3;
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, background: P.bg, opacity: prog(f, 0, 14) }} />
      <Grid color="rgba(21,20,15,0.075)" x={gx} y={gy} step={120} blur={0} />
      <Grid color="rgba(21,20,15,0.05)" x={gx * 2.2} y={gy * 2.2} step={480} blur={2} op={0.8} />
      <MBlurDef id="mb2" bx={bx} by={by} />
      <div style={{ position: "absolute", inset: 0, opacity: (1 - out) * prog(f, 0, 16), filter: out > 0.01 ? `blur(${out * 10}px)` : undefined }}>
        <div style={{ ...camStyle(cam), width: 10, height: 10, filter: mb ? "url(#mb2)" : undefined, willChange: "transform" }}>
          <Frame x={0} y={0} w={1440} h={1240} show={near(-200, o7)}>
            <HomeScreen start={0} rollStart={0} rollDur={1} staticFigure showBelow press={0} hideFigure />
          </Frame>
          <Frame x={PEOPLE.x} y={PEOPLE.y} w={1440} h={900} show={near(o7, o8)}>
            <PeopleScreen start={o7 + 4} select={o7 + c7.start(1) + 6} tab={tab} ti={ti} />
          </Frame>
          <Frame x={PAY.x} y={PAY.y} w={1440} h={1020} show={f > o8 - 80}>
            <PayRunScreen start={o8 + 4} rollStart={o8 + c8.start(2) + Math.round(c8.dur(2) * 0.12)} rollDur={Math.round(c8.dur(2) * 0.74)} heldAt={o8 + c8.start(3) + 24} height={1020} />
          </Frame>
        </div>
      </div>
      {/* S06 closing beat: "A decision." over a defocused plate */}
      <div style={{ position: "absolute", left: 960, top: 0, right: 0, bottom: 0, opacity: plate * (1 - prog(f, o7 - 8, 14)), backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
        background: `linear-gradient(to right, rgba(250,249,246,0) 0%, rgba(250,249,246,0.86) 28%)` }}>
        <div style={{ position: "absolute", left: 160, top: 250, width: 880 }}>
          <KWords words={c6.words(2).slice(0, 6)} display={["It", "is", "waiting", "for", "one", "thing."]} f={f - 0} size={52} weight={300} color={P.ink2} track="-0.02em" />
          <div style={{ marginTop: 6 }}>
            <KWords words={c6.words(2).slice(6, 8).map((w) => ({ ...w, s: w.s + 0 }))} display={["A", "decision."]} f={f} size={196} weight={300} color={P.ink} track="-0.045em" lh={1} lead={6} blur={16} dur={26} />
          </div>
        </div>
      </div>
      {/* S08 beat: "Held, and shown." */}
      <div style={{ position: "absolute", left: 980, top: 0, right: 0, bottom: 0, opacity: plate8, backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
        background: `linear-gradient(to right, rgba(250,249,246,0) 0%, rgba(250,249,246,0.9) 24%)` }}>
        <div style={{ position: "absolute", left: 130, top: 330, width: 760 }}>
          <KWords words={c8.words(4).map((w) => ({ ...w, s: w.s + o8 }))} display={["Held,", "and", "shown."]} f={f} size={150} weight={300} color={P.ink} track="-0.045em" lh={1} lead={6} blur={14} dur={24} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- */
const NODES = ["Attendance", "Leave", "Payroll", "Settlement", "Payables", "Ledger"];
const DESC = ["Hours, closed", "Balances and requests", "Net pay and the salary file", "Gratuity and final pay", "Expenses and supplier bills", "Journals and reports"];
const MODULES = ["People", "Time and attendance", "Leave", "Payroll", "Settlements", "Expenses", "Ledger", "Reports", "Hiring", "Documents", "Governance"];

/** Chain 3: S09 (paper) becomes S10 (ink) through an iris that opens from the Ledger node; the hairline carries over. */
export const S09: React.FC = () => {
  const c = useCx("S09"), d = useCx("S10");
  const f = c.f;
  const o10 = d.off;
  const X0 = 270, X1 = 1650;
  const up = sp(f, c.start(2) - 4, { damping: 28, stiffness: 100 });
  const CY = mix(650, 468, up);
  const nodeX = (i: number) => X0 + (i * (X1 - X0)) / 5;
  const lit = [c.start(0) - 2, c.start(0) + 12, c.start(0) + 24, c.wordAt(0, 7) - 6, c.wordAt(1, 0), c.wordAt(2, 13) - 6];
  const sheet = sp(f, c.start(2) + 6, { damping: 24, stiffness: 90 });
  // iris to ink
  const iris = prog(f, o10 - 12, 34, easeInOut);
  const R = iris * 2300;
  const defocus = iris * 6;
  // type per line
  const phrases: { line: number; idx: number[]; disp: string[]; size: number }[] = [
    { line: 0, idx: [3, 4, 6, 7], disp: ["Gratuity", "and", "final", "settlement."], size: 156 },
    { line: 1, idx: [0, 1, 2, 3], disp: ["Expenses", "and", "supplier", "bills."], size: 156 },
    { line: 2, idx: [8, 9, 10, 11, 12, 13], disp: ["Posts", "to", "the", "company's", "own", "ledger."], size: 120 },
    { line: 3, idx: [0, 1, 2, 3, 4, 5], disp: ["From", "attendance", "to", "ledger,", "one", "system."], size: 132 },
  ];
  const jr = [
    ["Salaries and wages", "Debit", 938680.94], ["Net pay payable", "Credit", 933730.94], ["Deductions payable", "Credit", 4950],
  ] as const;
  const dark = INK;
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, background: P.bg, opacity: prog(f, 8, 30) }} />
      <div style={{ position: "absolute", inset: 0, opacity: prog(f, 0, 18), filter: defocus ? `blur(${defocus}px)` : undefined }}>
        <Grid color="rgba(21,20,15,0.07)" x={-f * 0.5} y={-f * 0.15} step={120} />
        <Grid color="rgba(21,20,15,0.05)" x={-f * 1.3} y={-f * 0.4} step={480} blur={2} op={0.8} />
        {/* type plane */}
        {phrases.map((p) => {
          const s = c.start(p.line), nextS = p.line < 3 ? c.start(p.line + 1) : 9999;
          const ex = prog(f, nextS - 8, 14, easeInOut);
          if (f < s - 20 || ex >= 1) return null;
          return (
            <div key={p.line} style={{ position: "absolute", left: X0 - 6, top: mix(150, 100, up), width: 1400, opacity: 1 - ex, transform: `translateY(${-ex * 40}px)`, filter: ex > 0.02 ? `blur(${ex * 8}px)` : undefined }}>
              <KWords words={p.idx.map((i) => c.words(p.line)[i])} display={p.disp} f={f} size={p.size} weight={300} color={P.ink} track="-0.04em" lh={1.02} lead={6} blur={14} dur={24} />
            </div>
          );
        })}
        {/* chain */}
        <div style={{ position: "absolute", left: X0, top: CY, width: X1 - X0, height: 2, background: P.line }} />
        <div style={{ position: "absolute", left: X0, top: CY, width: (X1 - X0) * (interpolate(f, lit, [0, 1, 2, 3, 4, 5], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOut }) / 5), height: 2, background: P.ink }} />
        {NODES.map((n, i) => {
          const t = sp(f, lit[i], { damping: 20, stiffness: 160 });
          const x = nodeX(i);
          return (
            <div key={n} style={{ position: "absolute", left: x - 110, top: CY - 28, width: 220, textAlign: "center", opacity: 0.3 + 0.7 * clamp01(t * 1.5) }}>
              <div style={{ margin: "0 auto", width: 56, height: 56, borderRadius: 28, boxSizing: "border-box", border: `2px solid ${P.ink}`, background: t > 0.5 ? P.ink : P.bg, display: "grid", placeItems: "center", transform: `scale(${0.88 + t * 0.12})` }}>
                <div style={{ width: 14, height: 14, borderRadius: 7, background: t > 0.5 ? P.bg : P.ink }} />
              </div>
              <div style={{ marginTop: 20, fontSize: 30, fontWeight: 500, letterSpacing: "-0.01em" }}>{n}</div>
              <div style={{ marginTop: 6, fontSize: 19, color: P.ink2, lineHeight: 1.3 }}>{DESC[i]}</div>
            </div>
          );
        })}
        {/* sample posting */}
        <div style={{ position: "absolute", left: X0, top: 650, width: X1 - X0, opacity: clamp01(sheet * 1.4), transform: `translateY(${(1 - sheet) * 120}px) scale(${0.97 + sheet * 0.03})`, background: P.tone, border: `1px solid ${P.line}`, borderRadius: 8, padding: "26px 52px 20px", boxSizing: "border-box", boxShadow: SHADOW }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, borderBottom: `2px solid ${P.ink}`, paddingBottom: 14 }}>
            <div style={{ fontWeight: 600 }}>Payroll posting, October <span style={{ color: P.ink3, fontWeight: 400, marginLeft: 12 }}>sample entry</span></div>
            <div style={{ color: P.ink2 }}>Posted to the ledger on sign-off</div>
          </div>
          {jr.map(([a, b, v], i) => {
            const t = prog(f, c.start(2) + 22 + i * 14, 18, easeUI);
            return (
              <div key={a} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "11px 0", borderBottom: `1px solid ${P.line}`, opacity: t, transform: `translateY(${(1 - t) * 10}px)` }}>
                <div style={{ fontSize: 28 }}>{a}</div>
                <div style={{ display: "flex", gap: 56, alignItems: "baseline" }}>
                  <div style={{ fontSize: 20, color: P.ink3, width: 90 }}>{b}</div>
                  <div style={{ width: 340, textAlign: "right" }}><Amt v={v} size={32} weight={300} cur={false} /></div>
                </div>
              </div>
            );
          })}
          <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 14, fontSize: 21, color: P.ink2 }}>
            <div>Debits equal credits</div>
            <div style={{ display: "flex", gap: 40 }}><Amt v={938680.94} size={21} cur={false} /><Amt v={938680.94} size={21} cur={false} /></div>
          </div>
        </div>
      </div>

      {/* S10: ink, revealed by the iris from the Ledger node */}
      <div style={{ position: "absolute", inset: 0, clipPath: `circle(${R}px at ${X1}px ${CY}px)`, background: dark.bg, color: dark.ink }}>
        <Grid color="rgba(242,240,234,0.07)" x={-f * 0.4} y={-f * 0.1} step={120} />
        <Vignette strength={0.55} />
        <S10Body c={d} f={f - o10} />
      </div>
    </AbsoluteFill>
  );
};

const S10Body: React.FC<{ c: ReturnType<typeof useCx>; f: number }> = ({ c, f }) => {
  const T = INK;
  const X0 = 170, X1 = 1750, Y = 760;
  const nx = (i: number) => X0 + (i * (X1 - X0)) / 10;
  const finalS = c.start(11);
  const sink = prog(f, finalS - 6, 30, easeInOut);
  const startF = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => c.start(i));
  const lastLit = startF.reduce((a, s, i) => (f >= s - 2 ? i : a), -1);
  const lineW = (X1 - X0) * (interpolate(f, startF, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOut }) / 10);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* big current word */}
      {MODULES.map((m, i) => {
        const s = c.start(i), nxt = i < 10 ? c.start(i + 1) : finalS;
        const ex = prog(f, nxt - 9, 8, easeInOut);
        if (f < s - 14 || ex >= 1) return null;
        return (
          <div key={m} style={{ position: "absolute", left: X0 - 8, top: 250, width: 1500, opacity: 1 - ex, transform: `translateY(${-ex * 50}px)`, filter: ex > 0.02 ? `blur(${ex * 10}px)` : undefined }}>
            <KWords words={c.words(i)} display={[m.split(" ").map((w, k, a) => (k === a.length - 1 ? w + "." : w)).join(" ")]} f={f} size={196} weight={200} color={T.ink} track="-0.05em" lh={1} lead={5} blur={18} dur={22} />
          </div>
        );
      })}
      <div style={{ position: "absolute", left: X0 - 8, top: 230, width: 1600, opacity: prog(f, finalS - 4, 10) }}>
        <KWords words={c.words(11)} f={f} size={136} weight={300} color={T.ink} track="-0.045em" lh={1.04} lead={6} blur={16} dur={26} />
      </div>
      {/* the ribbon */}
      <div style={{ position: "absolute", left: X0, top: Y, width: X1 - X0, height: 1 + sink * 5, background: T.lineStrong, opacity: 0.55 }} />
      <div style={{ position: "absolute", left: X0, top: Y - sink * 2, width: lineW, height: 1 + sink * 5, background: T.ink }} />
      {MODULES.map((m, i) => {
        const s = startF[i];
        const t = sp(f, s - 2, { damping: 22, stiffness: 170 });
        const nxt = i < 10 ? startF[i + 1] : finalS;
        const cur = f >= s - 2 && f < nxt - 2;
        const gone = prog(f, finalS - 6, 24, easeInOut);
        return (
          <div key={m} style={{ position: "absolute", left: nx(i) - 70, top: Y - 14, width: 140, textAlign: "center", opacity: 1 - gone * 0.8 }}>
            <div style={{ margin: "0 auto", width: 28, height: 28, borderRadius: 14, boxSizing: "border-box", border: `2px solid ${f >= s - 2 ? T.ink : T.lineStrong}`, background: f >= s - 2 ? T.ink : T.bg, transform: `scale(${cur ? 1 + 0.3 * t : 0.7 + 0.3 * t})` }} />
            <div style={{ marginTop: 16, fontSize: 21, lineHeight: 1.25, color: cur ? T.ink : f >= s - 2 ? T.ink2 : T.ink3, opacity: f >= s - 2 ? 1 : 0.5, fontWeight: cur ? 500 : 400 }}>{m}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", right: 170, bottom: 90, fontSize: 26, color: T.ink3, fontFeatureSettings: '"tnum" 1', letterSpacing: "0.06em", opacity: 1 - prog(f, finalS - 6, 10) }}>
        {String(Math.max(0, lastLit + 1)).padStart(2, "0")} / 11
      </div>
    </div>
  );
};

/** S10 is rendered inside S09's chain. This export keeps the scene id in the order list. */
export const S10: React.FC = () => null;
export const S07: React.FC = () => null;
export const S08: React.FC = () => null;
