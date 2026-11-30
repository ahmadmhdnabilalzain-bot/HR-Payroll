import React from "react";
import { FONT, easeInOut, easeOut, easeUI, prog } from "../theme";
import { Amt, Hairline, Rise, Words, splitStarts, useCam } from "../lib/anim";
import { useCues, useTone } from "../lib/scene";
import { HomeScreen } from "../ui/home";
import { PayRunScreen, PeopleScreen } from "../ui/screens";

const Fill: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const tone = useTone();
  return <div style={{ position: "absolute", inset: 0, background: tone.bg, fontFamily: FONT, overflow: "hidden" }}>{children}</div>;
};

/** S06: Home. The figure rolls up as it is spoken; the camera pulls back, then pushes to the decision. */
export const S06: React.FC = () => {
  const c = useCues();
  const d1 = c.dur(1);
  const cam = useCam(1440, 1240, [
    { f: 0, s: 2.9, x: 430, y: 262 },
    { f: c.start(1), s: 2.9, x: 430, y: 262 },
    { f: c.end(1) + 6, s: 1.333, x: 720, y: 405 },
    { f: c.start(2), s: 1.333, x: 720, y: 405 },
    { f: c.end(2), s: 2.1, x: 380, y: 330 },
  ]);
  const press = prog(c.frame, c.end(2) - 14, 6, easeUI) - prog(c.frame, c.end(2) + 8, 8, easeUI);
  return (
    <Fill>
      <div style={cam}>
        <HomeScreen start={4} rollStart={8} rollDur={Math.round(c.start(1) + d1 * 0.12)} press={Math.max(0, press)} />
      </div>
    </Fill>
  );
};

/** S07: People workspace. */
export const S07: React.FC = () => {
  const c = useCues();
  const cam = useCam(1440, 900, [
    { f: 0, s: 1.25, x: 640, y: 380 },
    { f: c.start(1), s: 1.35, x: 760, y: 420 },
    { f: c.end(2), s: 1.75, x: 960, y: 520 },
    { f: c.end(3) + 20, s: 1.6, x: 900, y: 520 },
  ], 960, 520);
  const t2 = c.start(2);
  const tab = 2 * prog(c.frame, t2, 16, easeUI) + prog(c.frame, t2 + Math.round(c.dur(2) * 0.62), 16, easeUI);
  const ti = c.frame < t2 + 8 ? 0 : c.frame < t2 + Math.round(c.dur(2) * 0.62) + 8 ? 2 : 3;
  return (
    <Fill>
      <div style={cam}>
        <PeopleScreen start={4} select={c.start(1) + 6} tab={tab} ti={ti} />
      </div>
    </Fill>
  );
};

/** S08: payroll and the salary file. */
export const S08: React.FC = () => {
  const c = useCues();
  const d2 = c.dur(2);
  const cam = useCam(1440, 1020, [
    { f: 0, s: 1.3, x: 720, y: 300 },
    { f: c.start(2) - 20, s: 1.3, x: 720, y: 330 },
    { f: c.start(2) + 10, s: 1.85, x: 470, y: 330 },
    { f: c.start(3), s: 1.85, x: 470, y: 470 },
    { f: c.end(4), s: 1.55, x: 560, y: 470 },
  ]);
  return (
    <Fill>
      <div style={cam}>
        <PayRunScreen start={4} rollStart={c.start(2) + Math.round(d2 * 0.12)} rollDur={Math.round(d2 * 0.74)} heldAt={c.start(3) + 24} />
      </div>
    </Fill>
  );
};

const NODES = ["Attendance", "Leave", "Payroll", "Settlement", "Payables", "Ledger"];
const DESC = ["Hours, closed", "Balances and requests", "Net pay and the salary file", "Gratuity and final pay", "Expenses and supplier bills", "Journals and reports"];

/** S09: the chain from attendance to ledger, with a journal sheet. */
export const S09: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const at = [c.start(0) - 8, c.start(0) + 10, c.start(0) + 26, c.start(0) + Math.round(c.dur(0) * 0.55), c.start(1) + Math.round(c.dur(1) * 0.35), c.start(2) + Math.round(c.dur(2) * 0.72)];
  const X0 = 200, X1 = 1720;
  const sheet = prog(c.frame, c.start(2), 24, easeOut);
  const lines: [string, string, number, number][] = [
    ["Salaries and wages", "Debit", 938680.94, 0], ["Net pay payable", "Credit", 933730.94, 1], ["Deductions payable", "Credit", 4950, 2],
  ];
  const one = prog(c.frame, c.start(3), 20, easeOut);
  return (
    <Fill>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - prog(c.frame, c.start(2) - 6, 34, easeInOut)) * 190}px)` }}>
      <div style={{ position: "absolute", left: X0, top: 150, width: X1 - X0 }}>
        <Hairline start={at[0]} dur={c.start(2) + 40 - at[0]} width={X1 - X0} weight={2} color={tone.line} />
        <Hairline start={at[0]} dur={at[5] - at[0] + 10} width={X1 - X0} weight={2} color={tone.ink} style={{ marginTop: -2 }} />
      </div>
      {NODES.map((n, i) => {
        const x = X0 + (i * (X1 - X0)) / 5;
        const t = prog(c.frame, at[i], 16, easeUI);
        return (
          <div key={n} style={{ position: "absolute", left: x - 100, top: 120, width: 220, textAlign: "center", opacity: 0.25 + 0.75 * t }}>
            <div style={{ margin: "0 auto", width: 62, height: 62, borderRadius: 31, boxSizing: "border-box", border: `2px solid ${tone.ink}`, background: t > 0.5 ? tone.ink : tone.bg, display: "grid", placeItems: "center", transform: `scale(${0.9 + t * 0.1})` }}>
              <div style={{ width: 14, height: 14, borderRadius: 7, background: t > 0.5 ? tone.bg : tone.ink }} />
            </div>
            <div style={{ marginTop: 22, fontSize: 32, fontWeight: 500, letterSpacing: "-0.01em" }}>{n}</div>
            <div style={{ marginTop: 8, fontSize: 20, color: tone.ink2, lineHeight: 1.3 }}>{DESC[i]}</div>
          </div>
        );
      })}
      </div>
      <div style={{ position: "absolute", left: 360, top: 470, width: 1200, opacity: sheet, transform: `translateY(${(1 - sheet) * 40}px)`, background: tone.tone, border: `1px solid ${tone.line}`, borderRadius: 8, padding: "30px 56px 24px", boxSizing: "border-box" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, borderBottom: `2px solid ${tone.ink}`, paddingBottom: 16 }}>
          <div style={{ fontWeight: 600 }}>Payroll posting, October <span style={{ color: tone.ink3, fontWeight: 400, marginLeft: 12 }}>sample entry</span></div>
          <div style={{ color: tone.ink2 }}>Posted to the ledger on sign-off</div>
        </div>
        {lines.map(([a, b, v, i]) => {
          const t = prog(c.frame, c.start(2) + 18 + i * 14, 18, easeUI);
          return (
            <div key={a} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "14px 0", borderBottom: `1px solid ${tone.line}`, opacity: t, transform: `translateY(${(1 - t) * 10}px)` }}>
              <div style={{ fontSize: 28 }}>{a}</div>
              <div style={{ display: "flex", gap: 56, alignItems: "baseline" }}>
                <div style={{ fontSize: 20, color: tone.ink3, width: 90 }}>{b}</div>
                <div style={{ width: 340, textAlign: "right" }}><Amt v={v} size={32} weight={300} cur={false} /></div>
              </div>
            </div>
          );
        })}
        <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 18, fontSize: 22, color: tone.ink2 }}>
          <div>Debits equal credits</div>
          <div style={{ display: "flex", gap: 40 }}><Amt v={938680.94} size={22} cur={false} /><Amt v={938680.94} size={22} cur={false} /></div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 975, textAlign: "center", fontSize: 40, fontWeight: 500, letterSpacing: "-0.02em", opacity: one, transform: `translateY(${(1 - one) * 16}px)` }}>From attendance to ledger, one system.</div>
    </Fill>
  );
};

const MODULES = ["People", "Time and attendance", "Leave", "Payroll and the salary file", "Gratuity and settlements", "Expenses and payables", "Ledger and bookkeeping", "Reports", "Hiring and talent", "Documents and letters", "Governance and audit"];
const GROUPS: [number, number, string[]][] = [[0, 0, ["People.", "Time and attendance.", "Leave.", "Payroll."]], [1, 4, ["Settlements.", "Expenses.", "Ledger.", "Reports."]], [2, 8, ["Hiring.", "Documents.", "Governance."]]];

/** S10: the map, on ink. Each module lights as it is spoken. */
export const S10: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const starts: number[] = [];
  GROUPS.forEach(([li, , items]) => starts.push(...splitStarts(c.start(li), c.dur(li), items)));
  const one = prog(c.frame, c.start(3), 24, easeOut);
  return (
    <Fill>
      <div style={{ position: "absolute", left: 180, top: 70 }}>
        {MODULES.map((m, i) => {
          const t = prog(c.frame, starts[i], 10, easeUI);
          const next = i < 10 ? starts[i + 1] : c.start(3);
          const done = prog(c.frame, next, 14, easeUI);
          const col = t < 0.01 ? "rgba(242,240,234,0.22)" : `rgba(242,240,234,${1 - done * 0.45})`;
          return (
            <div key={m} style={{ height: 85, display: "flex", alignItems: "center", gap: 26, fontSize: 56, fontWeight: 300, letterSpacing: "-0.02em", color: col }}>
              <div style={{ width: 12 * (0.4 + 0.6 * t), height: 2, background: tone.ink, opacity: t }} />
              <div style={{ transform: `translateX(${(1 - t) * -8}px)` }}>{m}</div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 1180, top: 120, bottom: 120, width: 1, background: tone.line }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1, height: `${one * 100}%`, background: tone.ink }} />
      </div>
      <div style={{ position: "absolute", left: 1250, top: 400, width: 600 }}>
        <Words text="One record underneath all of it." start={c.start(3)} span={22} size={72} weight={500} track="-0.03em" lh={1.06} />
      </div>
    </Fill>
  );
};
