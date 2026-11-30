import React from "react";
import { useCurrentFrame } from "remotion";
import { FONT, easeOut, easeUI, prog } from "../theme";
import { Amt, Rise, Roll } from "../lib/anim";
import { useTone } from "../lib/scene";
import { Btn, Icon, Link, Mark, Shell } from "./shell";

const SERIES = [884, 890, 896, 895, 903, 908, 915, 912, 919, 923, 926.41, 933.73];
const MONTHS = ["Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"];

export const Chart: React.FC<{ start: number; w?: number; h?: number }> = ({ start, w = 620, h = 250 }) => {
  const frame = useCurrentFrame();
  const tone = useTone();
  const t = prog(frame, start, 60, easeOut);
  const x = (i: number) => 52 + (i * (w - 80)) / 11;
  const y = (v: number) => 20 + ((940 - v) / 70) * (h - 70);
  const solid = SERIES.slice(0, 11).map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join(" ");
  const len = 1200;
  return (
    <svg width={w} height={h} style={{ fontFamily: FONT, display: "block" }}>
      {[920, 900, 880].map((g) => (
        <g key={g}>
          <line x1={52} x2={w - 28} y1={y(g)} y2={y(g)} stroke={tone.line} />
          <text x={0} y={y(g) + 4} fontSize={13} fill={tone.ink2}>{g}k</text>
        </g>
      ))}
      {MONTHS.map((m, i) => <text key={m} x={x(i)} y={h - 8} fontSize={13} fill={tone.ink2} textAnchor="middle">{m}</text>)}
      <path d={solid} fill="none" stroke={tone.ink} strokeWidth={1.8} strokeDasharray={len} strokeDashoffset={len * (1 - t)} />
      <path d={`M${x(10)} ${y(SERIES[10])} L${x(11)} ${y(SERIES[11])}`} fill="none" stroke={tone.ink} strokeWidth={1.8} strokeDasharray="5 5" opacity={prog(frame, start + 50, 10)} />
      <circle cx={x(10)} cy={y(SERIES[10])} r={4} fill={tone.bg} stroke={tone.ink} strokeWidth={1.5} opacity={prog(frame, start + 46, 8)} />
      <circle cx={x(11)} cy={y(SERIES[11])} r={5} fill={tone.ink} opacity={prog(frame, start + 56, 8)} />
    </svg>
  );
};

const Spark: React.FC<{ pts: number[]; w?: number; h?: number }> = ({ pts, w = 90, h = 26 }) => {
  const tone = useTone();
  const mx = Math.max(...pts), mn = Math.min(...pts);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${(i * w) / (pts.length - 1)} ${h - ((p - mn) / (mx - mn || 1)) * (h - 4) - 2}`).join(" ");
  return <svg width={w} height={h}><path d={d} fill="none" stroke={tone.ink} strokeWidth={1.4} /></svg>;
};

export const Spine: React.FC<{ start: number; w: number; now?: number }> = ({ start, w, now = 2 }) => {
  const frame = useCurrentFrame();
  const tone = useTone();
  const steps = [["Check", "Done"], ["Review", "Done"], ["Sign off", "You are here"], ["File", "Next"], ["Paid", "Later"]];
  const colW = w / 5;
  const lineT = prog(frame, start, 40, easeOut);
  return (
    <div style={{ position: "relative", height: 100 }}>
      {steps.map(([a, b], i) => {
        const cx = i * colW + 11;
        const t = prog(frame, start + 6 + i * 8, 14, easeUI);
        return (
          <React.Fragment key={a}>
            {i < 4 && (
              <div style={{ position: "absolute", left: cx + 12, top: 11, width: (colW - 24) * lineT, height: 0,
                borderTop: i < now ? `2px solid ${tone.ink}` : i === now ? `2px dashed ${tone.ink}` : `2px solid ${tone.lineStrong}` }} />
            )}
            <div style={{ position: "absolute", left: cx - 11, top: 0, width: 22, height: 22, borderRadius: 11, boxSizing: "border-box", opacity: t,
              border: `2px solid ${i <= now ? tone.ink : tone.lineStrong}`, background: i < now ? tone.ink : tone.bg, display: "grid", placeItems: "center", color: tone.onInk }}>
              {i < now && <Icon n="check" s={13} c={tone.onInk} />}
              {i === now && <div style={{ width: 8, height: 8, borderRadius: 4, background: tone.ink }} />}
            </div>
            <div style={{ position: "absolute", left: i * colW, top: 36, opacity: t }}>
              <div style={{ fontSize: 15, fontWeight: i === now ? 600 : 500 }}>{a}</div>
              <div style={{ fontSize: 13, color: i === now ? tone.ink : tone.ink2, fontWeight: i === now ? 500 : 400 }}>{b}</div>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

const Kpi: React.FC<{ label: string; v: React.ReactNode; sub: string; pts: number[]; start: number }> = ({ label, v, sub, pts, start }) => {
  const tone = useTone();
  return (
    <Rise start={start} dy={10} style={{ borderRight: `1px solid ${tone.line}`, padding: "16px 0 16px 18px", flex: 1, position: "relative" }}>
      <div style={{ fontSize: 13, color: tone.ink2 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 300, lineHeight: 1.25 }}>{v}</div>
      <div style={{ fontSize: 13, color: tone.ink2 }}>{sub}</div>
      <div style={{ position: "absolute", right: 18, top: 28 }}><Spark pts={pts} /></div>
    </Rise>
  );
};

const Row: React.FC<{ a: string; b: string; r?: React.ReactNode; start: number }> = ({ a, b, r, start }) => {
  const tone = useTone();
  return (
    <Rise start={start} dy={8} style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", borderBottom: `1px solid ${tone.line}` }}>
      <div><div style={{ fontSize: 15 }}>{a}</div><div style={{ fontSize: 13, color: tone.ink2, marginTop: 2 }}>{b}</div></div>
      <div style={{ fontSize: 13, color: tone.ink2 }}>{r}</div>
    </Rise>
  );
};

/** Home (HR): hero, chart, pay-run spine, KPI strip, lists. Design size 1440 x ~1240. */
export const HomeScreen: React.FC<{
  start?: number; rollStart: number; rollDur: number; press?: number; hideProg?: number; why?: number; staticFigure?: boolean; height?: number; showBelow?: boolean; hideFigure?: boolean;
}> = ({ start = 0, rollStart, rollDur, press = 0, staticFigure, height = 1240, showBelow = true, hideFigure }) => {
  const tone = useTone();
  const frame = useCurrentFrame();
  const s = start;
  return (
    <Shell active="Home" height={height} footer={false}>
      <div style={{ position: "absolute", left: 48, right: 48, top: 24 }}>
        <Rise start={s} style={{ fontSize: 13, color: tone.ink2 }}>Home <span style={{ margin: "0 6px" }}>/</span> <span style={{ color: tone.ink }}>Today</span></Rise>
        <Rise start={s + 3} style={{ display: "flex", alignItems: "baseline", gap: 16, marginTop: 10 }}>
          <div style={{ fontSize: 28, fontWeight: 500, letterSpacing: "-0.01em" }}>Today</div>
          <div style={{ fontSize: 13 }}><Mark tone={tone} />4 waiting for you</div>
          <div style={{ marginLeft: "auto", fontSize: 13, color: tone.ink2 }}>Wednesday 28 October 2026</div>
        </Rise>
        {/* hero */}
        <div style={{ position: "absolute", left: 0, top: 78, width: 470 }}>
          <Rise start={s + 8} style={{ fontSize: 13, color: tone.ink2 }}>October 2026 net pay · 148 people <span style={{ marginLeft: 10, color: tone.warning }}><Mark kind="warn" tone={tone} />Waiting for sign off</span></Rise>
          <div style={{ marginTop: 14, height: 68 }} data-hero="figure">
            {hideFigure ? null : staticFigure ? <Amt v={933730.94} size={56} weight={300} curSize={22} /> : <div style={{ opacity: prog(frame, rollStart - 2, 6) }}><Roll to={933730.94} start={rollStart} dur={rollDur} size={56} weight={300} /></div>}
          </div>
          <Rise start={s + 14} style={{ fontSize: 13, color: tone.ink2, marginTop: 6, display: "flex", gap: 20 }}>
            <span>Gross <b style={{ color: tone.ink, fontWeight: 500 }}><Amt v={938680.94} size={13} cur={false} decColor={tone.ink} /></b></span>
            <span>Held <b style={{ color: tone.ink, fontWeight: 500 }}><Amt v={25300} size={13} cur={false} decColor={tone.ink} /></b></span>
            <span>In the file <b style={{ color: tone.ink, fontWeight: 500 }}><Amt v={908430.94} size={13} cur={false} decColor={tone.ink} /></b></span>
          </Rise>
          <Rise start={s + 18} style={{ marginTop: 14 }}><Link>Why this number</Link></Rise>
          <Rise start={s + 22} style={{ marginTop: 22, display: "flex", alignItems: "center", gap: 26 }}>
            <Btn label="Review and sign off" arrow press={press} />
            <Link size={15}>Fix 2 payment accounts</Link>
          </Rise>
        </div>
        {/* chart */}
        <div style={{ position: "absolute", left: 500, top: 70, width: 630 }}>
          <Rise start={s + 10} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Net pay, last 12 months</div>
            <div style={{ fontSize: 13, color: tone.ink2 }}>November 2025 to October 2026. October is unpaid, dashed.</div>
          </Rise>
          <div style={{ marginTop: 14 }}><Chart start={s + 14} /></div>
        </div>
        {/* spine */}
        {showBelow && (
          <>
            <div style={{ position: "absolute", left: 0, right: 0, top: 380, borderTop: `2px solid ${tone.ink}`, paddingTop: 18 }}>
              <Rise start={s + 30} style={{ display: "flex", justifyContent: "space-between" }}><div style={{ fontSize: 15, fontWeight: 600 }}>October pay run</div><div style={{ fontSize: 13, color: tone.ink2 }}>Step 3 of 5</div></Rise>
              <div style={{ marginTop: 18 }}><Spine start={s + 34} w={1128} /></div>
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 540, borderTop: `2px solid ${tone.ink}`, display: "flex" }}>
              <Kpi start={s + 50} label="People on payroll" v="148" sub="2 joining in November" pts={[6, 7, 7.5, 8, 9]} />
              <Kpi start={s + 54} label="Held pay" v={<Amt v={25300} size={28} weight={300} cur={false} />} sub="2 people, payment account" pts={[1, 1, 1, 1, 1, 3, 6]} />
              <Kpi start={s + 58} label="Documents expiring, 30 days" v="7" sub="3 this week" pts={[2, 6, 3, 6, 4, 7, 5]} />
              <Kpi start={s + 62} label="Requests open" v="11" sub="Oldest 5 days" pts={[3, 5, 3, 6, 4, 6, 5]} />
            </div>
            <div style={{ position: "absolute", left: 0, top: 676, width: 450, borderTop: `2px solid ${tone.ink}`, paddingTop: 14 }}>
              <Rise start={s + 66} style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Waiting for a decision <span style={{ fontWeight: 400, color: tone.ink2, marginLeft: 6 }}>4</span></Rise>
              <Row start={s + 70} a="Leave, 12 days from 8 December" b="Rashid Khan, Operations" r="Leave" />
              <Row start={s + 74} a="Salary change, from 1 January" b="Hanan Al Qasimi, Finance" r="Pay" />
              <Row start={s + 78} a="Offer letter, grade 7" b="Daniel Okafor, Engineering" r="Offer" />
              <Row start={s + 82} a="Final settlement, 1 leaver" b="Noura Al Ketbi, Compliance" r="Leaver" />
            </div>
            <div style={{ position: "absolute", left: 482, top: 676, width: 360, borderTop: `2px solid ${tone.ink}`, paddingTop: 14 }}>
              <Rise start={s + 70} style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Fix <span style={{ fontWeight: 400, color: tone.ink2, marginLeft: 6 }}>2</span></Rise>
              <Row start={s + 74} a="Omar Haddad" b="Payment account missing" r={<Amt v={14500} size={13} cur={false} decColor={tone.ink2} />} />
              <Row start={s + 78} a="Sara Al Hashimi" b="Account failed the check" r={<Amt v={10800} size={13} cur={false} decColor={tone.ink2} />} />
            </div>
            <div style={{ position: "absolute", left: 872, top: 676, width: 256, borderTop: `2px solid ${tone.ink}`, paddingTop: 14 }}>
              <Rise start={s + 74} style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>Coming up</Rise>
              <Row start={s + 78} a="Today" b="6 people are out, 2 on leave" />
              <Row start={s + 82} a="Thu 29 Oct" b="The file is due with Finance" />
            </div>
          </>
        )}
      </div>
    </Shell>
  );
};
