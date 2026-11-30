import React from "react";
import { FONT, easeInOut, easeOut, easeUI, prog } from "../theme";
import { Amt, HideCtx, Hairline, Rise, Words, splitStarts, useCam } from "../lib/anim";
import { useCues, useTone } from "../lib/scene";
import { HomeScreen } from "../ui/home";
import { ArabicHome, CommandSurface, ExportGrid, MiniPdf, PayslipSheet, Phone, SourceLegend, WhyDrawer } from "../ui/extras";
import { Icon, Mark, Switch } from "../ui/shell";

const Fill: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg }) => {
  const tone = useTone();
  return <div style={{ position: "absolute", inset: 0, background: bg ?? tone.bg, fontFamily: FONT, overflow: "hidden" }}>{children}</div>;
};

/** S11: Why this number. Home, a scrim, the drawer, then the source statuses. */
export const S11: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const open = prog(c.frame, c.start(1) - 4, 22, easeOut);
  const cam = useCam(1440, 900, [
    { f: 0, s: 1.333, x: 720, y: 450 },
    { f: c.start(0) + 20, s: 2.4, x: 400, y: 300 },
    { f: c.start(1) - 6, s: 2.4, x: 400, y: 300 },
    { f: c.start(1) + 24, s: 1.55, x: 1060, y: 440 },
    { f: c.end(1), s: 1.55, x: 1060, y: 470 },
  ]);
  const legend = prog(c.frame, c.end(1) + 16, 16, easeOut);
  const homeOut = prog(c.frame, c.end(1) + 4, 12, easeInOut);
  const press = Math.max(0, prog(c.frame, c.start(1) - 14, 5, easeUI) - prog(c.frame, c.start(1), 8, easeUI));
  return (
    <Fill>
      <div style={{ opacity: 1 - homeOut, position: "absolute", inset: 0 }}>
        <div style={cam}>
          <HomeScreen start={0} rollStart={0} rollDur={1} staticFigure showBelow height={900} press={press * 0} />
          <div style={{ position: "absolute", inset: 0, background: `rgba(21,20,15,${0.32 * open})` }} />
          <WhyDrawer open={open} rows={8} start={c.start(1) + 14} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 300, top: 140, width: 1320, opacity: legend }}>
        <div style={{ fontSize: 24, color: tone.ink2, marginBottom: 12 }}>How well each rule is sourced</div>
        <Hairline start={c.end(1) + 16} dur={30} width={1320} weight={2} />
        <SourceLegend start={c.end(1) + 22} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 880, textAlign: "center", opacity: prog(c.frame, c.start(2) - 6, 16) }}>
        <Words text="Why this number." start={c.start(2)} span={10} size={92} weight={500} align="center" track="-0.03em" />
      </div>
    </Fill>
  );
};

/** S12: the not-computed list on a payslip. */
export const S12: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const cam = useCam(800, 1500, [
    { f: 0, s: 1.55, x: 400, y: 250 },
    { f: c.start(0) + 40, s: 1.55, x: 400, y: 280 },
    { f: c.end(0) + 10, s: 1.58, x: 400, y: 560 },
    { f: c.end(1), s: 1.62, x: 400, y: 575 },
  ], 960, 540);
  const hl = c.start(1);
  return (
    <Fill bg={tone.tone2}>
      <div style={cam}>
        <PayslipSheet start={4} hl={hl} hlOn={Math.round((c.dur(1) * 0.5) / 7)} />
      </div>
    </Fill>
  );
};

const FP = ["8b2e55d1", "3f9a1c07", "c7d04e62", "51ab9f38", "e60c2d94", "0a7f81b3", "b93d6e20"];
const ENT: [number, string, string, string][] = [
  [9, "28 Oct 09:12", "Hanan Al Qasimi", "Salary change decided"],
  [10, "28 Oct 10:40", "Fatima Al Mansoori", "Changes explained, 6 of 6"],
  [11, "28 Oct 11:05", "Rashid Khan", "Leave decided"],
  [12, "28 Oct 13:30", "Aisha Rahman", "Held payments reviewed"],
  [13, "28 Oct 14:02", "Aisha Rahman", "Pay run signed off"],
  [14, "28 Oct 14:20", "Khalid Rahman", "Pay run released"],
];

/** S13: two people, and a chained audit trail that notices a changed line. */
export const S13: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const tamper = prog(c.frame, c.end(2) - 54, 14, easeUI);
  const tOn = tamper > 0.5;
  const card = (i: number, role: string, who: string, dept: string, at: number, time: string) => {
    const t = prog(c.frame, at, 22, easeOut);
    const tick = prog(c.frame, at + 16, 10, easeUI);
    return (
      <div style={{ position: "absolute", left: 160 + i * 980, top: 90, width: 620, height: 230, borderTop: `2px solid ${tone.ink}`, opacity: t, transform: `translateY(${(1 - t) * 24}px)` }}>
        <div style={{ fontSize: 24, color: tone.ink2, marginTop: 20 }}>{role}</div>
        <div style={{ fontSize: 64, fontWeight: 500, letterSpacing: "-0.02em", marginTop: 8 }}>{who}</div>
        <div style={{ fontSize: 28, color: tone.ink2, marginTop: 8, display: "flex", alignItems: "center", gap: 14 }}>
          {dept}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, marginLeft: 8, opacity: tick, color: tone.ink }}><span style={{ width: 22, height: 22, background: tone.ink, display: "grid", placeItems: "center" }}><Icon n="check" s={15} c={tone.onInk} /></span>{time}</span>
        </div>
      </div>
    );
  };
  const rowsStart = c.start(2) + 4;
  return (
    <Fill>
      {card(0, "Signs off", "Aisha Rahman", "HR", c.start(1) - 4, "14:02")}
      {card(1, "Releases", "Khalid Rahman", "Finance", c.start(1) + Math.round(c.dur(1) * 0.5), "14:20")}
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontSize: 90, fontWeight: 200, color: tone.ink3, opacity: prog(c.frame, c.start(1) + Math.round(c.dur(1) * 0.5), 16) }}>{"≠"}</div>
      <div style={{ position: "absolute", left: 160, top: 370, width: 1600 }}>
        <Rise start={rowsStart - 6} style={{ display: "flex", fontSize: 22, color: tone.ink3, padding: "0 0 14px", borderBottom: `2px solid ${tone.ink}` }}>
          <div style={{ width: 100 }}>Entry</div><div style={{ width: 240 }}>When</div><div style={{ width: 360 }}>Who</div><div style={{ flex: 1 }}>Action</div><div style={{ width: 470 }}>Fingerprint, linked to the one before</div>
        </Rise>
        {ENT.map(([n, when, who, act], i) => {
          const isT = n === 11;
          const t = prog(c.frame, rowsStart + i * 9, 16, easeUI);
          const hit = isT && tOn;
          return (
            <div key={n} style={{ display: "flex", alignItems: "center", height: 72, fontSize: 28, borderBottom: `1px solid ${tone.line}`, opacity: t, transform: `translateY(${(1 - t) * 10}px)`, background: hit ? `rgba(128,124,112,.18)` : "transparent", margin: "0 -14px", padding: "0 14px" }}>
              <div style={{ width: 100, color: tone.ink3, fontFeatureSettings: '"tnum" 1' }}>{n}</div>
              <div style={{ width: 240, color: tone.ink2, fontSize: 24 }}>{when}</div>
              <div style={{ width: 360 }}>{who}</div>
              <div style={{ flex: 1 }}>{act}{hit && <span style={{ color: tone.ink2 }}> (edited)</span>}</div>
              <div style={{ width: 470, fontFamily: '"DejaVu Sans Mono", "Noto Sans Mono", monospace', fontSize: 23, color: hit ? tone.warning : tone.ink2 }}>
                {hit ? <><Mark kind="warn" tone={tone} />{"≠ "}</> : null}{FP[i + 1]} <span style={{ color: tone.ink3 }}>{"←"} {FP[i]}</span>
              </div>
            </div>
          );
        })}
        <div style={{ marginTop: 30, fontSize: 34, display: "flex", alignItems: "center", opacity: prog(c.frame, rowsStart + 62, 16, easeUI) }}>
          {tOn ? <><Mark kind="warn" tone={tone} size={12} /><span style={{ color: tone.warning }}>Chain broken at entry 11: its fingerprint no longer matches</span></>
            : <><Mark kind="done" tone={tone} size={12} />Chain checked: all 15 entries fit</>}
        </div>
      </div>
    </Fill>
  );
};

/** S14: Hide amounts, on screen, in exports, on the PDF. */
export const S14: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const flipAt = c.start(0) + Math.round(c.dur(0) * 0.5);
  const sw = prog(c.frame, flipAt, 10, easeUI);
  const hide = sw;
  const starts = splitStarts(c.start(1), c.dur(1), ["On screen.", "In exports.", "On the PDF."]);
  const lab = (i: number, text: string) => {
    const on = prog(c.frame, starts[i], 10, easeUI);
    return <div style={{ marginTop: 30, fontSize: 34, fontWeight: 500, letterSpacing: "-0.01em", color: on > 0.4 ? tone.ink : tone.ink3 }}>{text}<div style={{ height: 2, width: `${on * 100}%`, background: tone.ink, marginTop: 8 }} /></div>;
  };
  const sc = 1.0;
  return (
    <Fill>
      <HideCtx.Provider value={hide}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 70, display: "flex", justifyContent: "center" }}>
          <div style={{ transform: "scale(2.6)", transformOrigin: "50% 0" }}><Switch on={sw} label="Hide amounts" tone={tone} /></div>
        </div>
        <div style={{ position: "absolute", left: 70, top: 300, width: 1500, display: "flex", gap: 70, transform: "scale(1.2)", transformOrigin: "0 0" }}>
          <Rise start={c.start(0) - 10} dy={20} style={{ width: 520 }}>
            <div style={{ height: 470, border: `1px solid ${tone.line}`, background: tone.tone, padding: 36, boxSizing: "border-box" }}>
              <div style={{ fontSize: 15, color: tone.ink2 }}>October 2026 net pay · 148 people</div>
              <div style={{ marginTop: 18 }}><Amt v={933730.94} size={56} weight={300} curSize={22} /></div>
              <div style={{ fontSize: 17, color: tone.ink2, marginTop: 26, display: "flex", flexDirection: "column", gap: 14 }}>
                <div>Gross <Amt v={938680.94} size={17} cur={false} decColor={tone.ink} color={tone.ink} /></div>
                <div>Held <Amt v={25300} size={17} cur={false} decColor={tone.ink} color={tone.ink} /></div>
                <div>In the file <Amt v={908430.94} size={17} cur={false} decColor={tone.ink} color={tone.ink} /></div>
              </div>
            </div>
            {lab(0, "On screen")}
          </Rise>
          <Rise start={c.start(0) - 4} dy={20} style={{ width: 460 }}>
            <div style={{ height: 470 }}><ExportGrid /></div>
            {lab(1, "In exports")}
          </Rise>
          <Rise start={c.start(0) + 2} dy={20} style={{ width: 360 }}>
            <MiniPdf />
            {lab(2, "On the PDF")}
          </Rise>
        </div>
      </HideCtx.Provider>
    </Fill>
  );
};

/** S15: Arabic, phone, and the command surface. */
export const S15: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const a = prog(c.frame, 4, 22, easeOut);
  const toPhone = prog(c.frame, c.start(1) - 6, 34, easeInOut);
  const toCmd = prog(c.frame, c.start(2) - 4, 24, easeInOut);
  const phone = prog(c.frame, c.start(1) + 4, 30, easeOut);
  const chars = Math.min(19, Math.max(0, Math.floor((c.frame - (c.start(2) + 12)) / 2.2)));
  const res = prog(c.frame, c.start(2) + 12 + 19 * 2.2, 14, easeUI);
  const out = 1 - prog(c.frame, c.start(2) - 4, 12, easeInOut);
  const cmdIn = prog(c.frame, c.start(2) + 6, 20, easeOut);
  const s = 1.22 - toPhone * 0.5;
  return (
    <Fill>
      <div style={{ position: "absolute", inset: 0, opacity: out }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1440, height: 700, transformOrigin: "0 0",
          transform: `translate(${60 - toPhone * 20 + (1 - a) * 30}px, ${120 + toPhone * 160}px) scale(${s})`, opacity: a }}>
          <ArabicHome start={8} />
        </div>
        <div style={{ position: "absolute", left: 1290, top: 60, transform: "scale(1.12)", transformOrigin: "0 0" }}><Phone rise={phone} /></div>
      </div>
      <div style={{ position: "absolute", left: 336, top: 190, transform: `translateY(${(1 - cmdIn) * 30}px) scale(1.45)`, transformOrigin: "0 0", opacity: cmdIn }}>
        <CommandSurface chars={chars} res={res} />
      </div>
    </Fill>
  );
};
