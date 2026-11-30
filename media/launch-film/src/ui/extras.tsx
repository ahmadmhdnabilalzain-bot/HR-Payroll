import React from "react";
import { useCurrentFrame } from "remotion";
import { FONT, NUMS, easeOut, easeUI, prog } from "../theme";
import { Amt, Rise } from "../lib/anim";
import { useTone } from "../lib/scene";
import { Icon, Mark, Shell } from "./shell";

/** Why-this-number drawer (strings from the product's concept D). */
export const WhyDrawer: React.FC<{ open: number; rows: number; start: number }> = ({ open, start }) => {
  const tone = useTone();
  const frame = useCurrentFrame();
  const R: [string, number, boolean?][] = [
    ["Net pay, September", 926410.18], ["Joiner, Hind Al Dhaheri", 17500], ["Overtime, 14 people", 8420], ["Promotion from 1 Oct, Tariq Mansour", 1500],
    ["Leaver, Mariam Yusuf", -16100], ["Unpaid leave, 3 people", -2400], ["Deduction updates", -1599.24],
  ];
  const sign = (v: number) => v > 0;
  return (
    <div style={{ position: "absolute", right: 0, top: 56, bottom: 0, width: 400, background: tone.bg, borderLeft: `1px solid ${tone.line}`, transform: `translateX(${(1 - open) * 420}px)`, fontFamily: FONT, color: tone.ink }}>
      <div style={{ display: "flex", alignItems: "center", padding: "0 20px", height: 64, borderBottom: `1px solid ${tone.line}` }}>
        <div style={{ fontSize: 17, fontWeight: 500, flex: 1 }}>Why this number</div>
        <div style={{ width: 40, height: 40, border: `1px solid ${tone.ink}`, borderRadius: 4, display: "grid", placeItems: "center" }}><Icon n="close" s={18} /></div>
      </div>
      <div style={{ padding: "16px 20px 0", fontSize: 13, color: tone.ink2, lineHeight: 1.45 }}>October net pay moved by 7,320.76 because of 6 changes.</div>
      <div style={{ padding: "6px 20px 0" }}>
        {R.map(([a, v], i) => (
          <Rise key={a} start={start + i * 7} dy={6} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "11px 0", borderBottom: `1px solid ${tone.line}`, fontSize: 14 }}>
            <span style={{ maxWidth: 230 }}>{a}</span><Amt v={v} size={14} cur={false} sign={sign(v) && i > 0} decColor={tone.ink3} />
          </Rise>
        ))}
        <Rise start={start + 7 * 7} dy={6} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: `2px solid ${tone.ink}`, fontSize: 14, fontWeight: 500, marginTop: -1 }}>
          <span>Net pay, October</span><Amt v={933730.94} size={14} cur={false} weight={500} />
        </Rise>
        {[["Gross pay", 938680.94], ["Deductions", -4950], ["Held, 2 people", -25300]].map(([a, v], i) => (
          <Rise key={a as string} start={start + 8 * 7 + i * 5} dy={6} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${tone.line}`, fontSize: 14, marginTop: i === 0 ? 16 : 0 }}>
            <span>{a}</span><Amt v={v as number} size={14} cur={false} decColor={tone.ink3} />
          </Rise>
        ))}
        <Rise start={start + 11 * 7} dy={6} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: `2px solid ${tone.ink}`, fontSize: 14, fontWeight: 500 }}>
          <span>In the file</span><Amt v={908430.94} size={14} cur={false} weight={500} />
        </Rise>
        <Rise start={start + 12 * 7} dy={6} style={{ fontSize: 12, color: tone.ink2, lineHeight: 1.45, marginTop: 6 }}>Source: 148 pay records, time closed 27 Oct, 6 change records. Last changed by Aisha Rahman, 14:02.</Rise>
      </div>
    </div>
  );
};

/** Source-status legend shown in the "Why this number" scene. */
export const SourceLegend: React.FC<{ start: number }> = ({ start }) => {
  const tone = useTone();
  const items: [string, string][] = [["Official", "A primary source is read"], ["Secondary", "Reported by a reputable source"], ["Convention", "Common practice, not law"], ["Unsourced", "No source found"]];
  return (
    <div style={{ fontFamily: FONT }}>
      {items.map(([a, b], i) => (
        <Rise key={a} start={start + i * 12} dy={10} style={{ display: "flex", alignItems: "baseline", gap: 24, padding: "20px 0", borderBottom: `1px solid ${tone.line}` }}>
          <span style={{ width: 14, height: 14, flex: "none", background: i === 0 ? tone.ink : i === 1 ? tone.ink2 : "transparent", border: `2px solid ${tone.ink}`, opacity: i === 3 ? 0.6 : 1, transform: "translateY(1px)" }} />
          <span style={{ fontSize: 38, fontWeight: 500, width: 280, letterSpacing: "-0.01em" }}>{a}</span>
          <span style={{ fontSize: 24, color: tone.ink2 }}>{b}</span>
        </Rise>
      ))}
    </div>
  );
};

export const NOT_COMPUTED = [
  "Personal income tax: n/a",
  "Unemployment insurance (ILOE): not computed",
  "Bonuses, commissions and benefits in kind: no input",
  "Pension reduction for unpaid leave: not computed",
  "Ramadan reduced hours: not applied",
  "Limit on sanction deductions: not checked",
  "A mid-month salary change: one basic and one set of allowances per month",
];

export const PayslipSheet: React.FC<{ hl: number; hlOn: number; start: number; mask?: boolean; compact?: boolean }> = ({ hl, hlOn, start, compact }) => {
  const tone = useTone();
  const frame = useCurrentFrame();
  return (
    <div style={{ width: 800, background: tone.bg, border: `1px solid ${tone.line}`, borderRadius: 4, padding: "56px 64px 56px", boxSizing: "border-box", fontFamily: FONT, color: tone.ink }}>
      <Rise start={start} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: `2px solid ${tone.ink}`, paddingBottom: 22 }}>
        <div><div style={{ fontSize: 13, color: tone.ink2 }}>Payslip</div><div style={{ fontSize: 28, fontWeight: 500, letterSpacing: "-0.01em", marginTop: 4 }}>October 2026</div></div>
        <div style={{ textAlign: "right", fontSize: 13, color: tone.ink2, lineHeight: 1.5 }}><div style={{ fontSize: 17, color: tone.ink, fontWeight: 500 }}>Priya Nair</div>Senior accountant, Finance<br />Paid 30 October 2026</div>
      </Rise>
      <Rise start={start + 8} style={{ marginTop: 26 }}>
        <div style={{ fontSize: 13, color: tone.ink2, marginBottom: 6 }}>Earnings</div>
        {[["Basic", 14500], ["Housing and transport", 5000]].map(([a, v]) => (
          <div key={a as string} style={{ display: "flex", justifyContent: "space-between", padding: "13px 0", borderBottom: `1px solid ${tone.line}`, fontSize: 15 }}><span>{a}</span><Amt v={v as number} size={15} cur={false} decColor={tone.ink3} /></div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 0", borderTop: `2px solid ${tone.ink}`, fontSize: 17, fontWeight: 600, marginTop: -1 }}><span>Net pay</span><Amt v={19500} size={17} weight={600} /></div>
      </Rise>
      {!compact && (
        <Rise start={start + 16} style={{ marginTop: 34 }}>
          <div style={{ fontSize: 17, fontWeight: 600, borderTop: `2px solid ${tone.ink}`, paddingTop: 18 }}>Not computed on this payslip</div>
          <div style={{ fontSize: 13, color: tone.ink2, marginTop: 4 }}>What this payslip did not calculate, so nothing is assumed.</div>
          <div style={{ marginTop: 10 }}>
            {NOT_COMPUTED.map((l, i) => {
              const on = prog(frame, hl + i * hlOn, 12, easeUI);
              return (
                <div key={l} style={{ display: "flex", gap: 14, padding: "12px 10px", margin: "0 -10px", borderBottom: `1px solid ${tone.line}`, fontSize: 14, background: `rgba(128,124,112,${0.16 * on})`, color: on > 0.4 ? tone.ink : tone.ink2 }}>
                  <span style={{ width: 8, height: 8, marginTop: 6, border: `1px solid ${tone.ink}`, background: on > 0.4 ? tone.ink : "transparent", flex: "none" }} />{l}
                </div>
              );
            })}
          </div>
        </Rise>
      )}
    </div>
  );
};

/** Compact payslip for the PDF panel, honouring Hide amounts through Amt. */
export const MiniPdf: React.FC = () => {
  const tone = useTone();
  return (
    <div style={{ width: 360, height: 470, background: "#fffefb", border: `1px solid ${tone.line}`, borderRadius: 3, padding: 26, boxSizing: "border-box", fontFamily: FONT, color: "#15140f" }}>
      <div style={{ fontSize: 11, color: "#66635a" }}>Payslip</div>
      <div style={{ fontSize: 19, fontWeight: 500, marginTop: 2 }}>October 2026</div>
      <div style={{ fontSize: 11, color: "#66635a", marginTop: 4 }}>Priya Nair, Senior accountant, Finance</div>
      <div style={{ borderTop: "2px solid #15140f", marginTop: 14 }} />
      {[["Basic", 14500], ["Housing and transport", 5000]].map(([a, v]) => (
        <div key={a as string} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #dcd9d0", fontSize: 12 }}><span>{a}</span><Amt v={v as number} size={12} cur={false} color="#15140f" decColor="#66635a" /></div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: "2px solid #15140f", fontSize: 13, fontWeight: 600, marginTop: -1 }}><span>Net pay</span><Amt v={19500} size={13} weight={600} color="#15140f" decColor="#15140f" /></div>
      <div style={{ marginTop: 18, fontSize: 11, color: "#66635a" }}>Not computed on this payslip</div>
      {[0.9, 0.7, 0.8].map((w, i) => <div key={i} style={{ height: 3, width: `${w * 100}%`, background: "#dcd9d0", marginTop: 10 }} />)}
    </div>
  );
};

export const ExportGrid: React.FC = () => {
  const tone = useTone();
  const rows: [string, number][] = [["Aisha Rahman", 21400], ["Omar Haddad", 14500], ["Priya Nair", 19500], ["Fatima Al Mansoori", 17250], ["Sara Al Hashimi", 10800], ["Hassan Karimi", 12900]];
  return (
    <div style={{ width: 460, border: `1px solid ${tone.lineStrong}`, background: tone.bg, fontFamily: FONT, fontSize: 14, color: tone.ink }}>
      <div style={{ display: "flex", background: tone.tone2, fontWeight: 600, borderBottom: `1px solid ${tone.lineStrong}` }}>
        {["A", "B", "C"].map((c) => <div key={c} style={{ flex: c === "A" ? 1.4 : 1, padding: "6px 10px", color: tone.ink2, fontSize: 12, borderRight: `1px solid ${tone.line}` }}>{c}</div>)}
      </div>
      <div style={{ display: "flex", fontWeight: 600, borderBottom: `1px solid ${tone.line}` }}><div style={{ flex: 1.4, padding: "9px 10px" }}>Name</div><div style={{ flex: 1, padding: "9px 10px" }}>Currency</div><div style={{ flex: 1, padding: "9px 10px", textAlign: "right" }}>Net pay</div></div>
      {rows.map(([n, v]) => (
        <div key={n} style={{ display: "flex", borderBottom: `1px solid ${tone.line}` }}><div style={{ flex: 1.4, padding: "9px 10px" }}>{n}</div><div style={{ flex: 1, padding: "9px 10px", color: tone.ink2 }}>AED</div>
          <div style={{ flex: 1, padding: "9px 10px", textAlign: "right" }}><Amt v={v} size={14} cur={false} decColor={tone.ink} /></div></div>
      ))}
    </div>
  );
};

export const Phone: React.FC<{ rise: number }> = ({ rise }) => {
  const tone = useTone();
  const jobs: [string, string][] = [["Payslips", "Latest: September"], ["Request leave", "18.5 days left"], ["Clock in", "Not started today"], ["Letters", "1 ready"], ["Documents", "Visa valid to Aug 2027"], ["Ask HR", "Usually answered today"]];
  return (
    <div style={{ width: 360, height: 780, border: `10px solid ${tone.ink}`, borderRadius: 44, boxSizing: "content-box", background: tone.bg, overflow: "hidden", position: "relative", fontFamily: FONT, color: tone.ink, transform: `translateY(${(1 - rise) * 160}px)`, opacity: rise }}>
      <div style={{ height: 52, display: "flex", alignItems: "center", padding: "0 16px", borderBottom: `1px solid ${tone.line}` }}>
        <div style={{ width: 28, height: 28, borderRadius: 4, background: tone.ink, color: tone.onInk, display: "grid", placeItems: "center", fontWeight: 700, fontSize: 15 }}>M</div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 14, alignItems: "center" }}><Icon n="search" s={20} /><div style={{ width: 36, height: 36, borderRadius: 18, border: `1px solid ${tone.ink}`, display: "grid", placeItems: "center", fontSize: 12, fontWeight: 600 }}>PN</div></div>
      </div>
      <div style={{ padding: "16px 16px 0" }}>
        <div style={{ fontSize: 22, fontWeight: 500 }}>Hello, Priya</div>
        <div style={{ fontSize: 13, color: tone.ink2, marginTop: 14 }}>October pay arrives Friday 30 October</div>
        <div style={{ marginTop: 10 }}><Amt v={19500} size={56} weight={300} curSize={22} /></div>
        <div style={{ fontSize: 13, marginTop: 8 }}><Mark kind="done" tone={tone} />On schedule</div>
        <div style={{ marginTop: 14, height: 52, borderRadius: 4, background: tone.ink, color: tone.onInk, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, fontSize: 17, fontWeight: 500 }}>Open payslip<Icon n="arrow" s={18} c={tone.onInk} /></div>
        <div style={{ marginTop: 22, borderTop: `2px solid ${tone.ink}`, paddingTop: 10, fontSize: 15, fontWeight: 600, borderBottom: `2px solid ${tone.ink}`, paddingBottom: 10 }}>Everyday jobs</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
          {jobs.map(([a, b], i) => (
            <div key={a} style={{ padding: "14px 0 14px 4px", borderBottom: `1px solid ${tone.line}`, borderRight: i % 2 === 0 ? `1px solid ${tone.line}` : "none", paddingLeft: i % 2 ? 16 : 4 }}>
              <Icon n="doc" s={18} /><div style={{ fontSize: 15, marginTop: 10 }}>{a}</div><div style={{ fontSize: 12, color: tone.ink2, marginTop: 2 }}>{b}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 60, borderTop: `1px solid ${tone.line}`, display: "flex", justifyContent: "space-around", alignItems: "center", fontSize: 11, background: tone.bg }}>
        {["Home", "Pay", "Time", "Requests", "Me"].map((t, i) => <div key={t} style={{ textAlign: "center", fontWeight: i === 0 ? 600 : 400, color: i === 0 ? tone.ink : tone.ink2 }}>{t}</div>)}
      </div>
    </div>
  );
};

/** Arabic Home, built from the product's right-to-left strings (concept D). */
export const ArabicHome: React.FC<{ start: number }> = ({ start }) => {
  const tone = useTone();
  const rail = ["الرئيسية", "الوارد", "الموظفون", "الوقت", "الرواتب", "التقارير", "الإعدادات"];
  return (
    <div dir="rtl" style={{ position: "relative", width: 1440, height: 700, background: tone.bg, border: `1px solid ${tone.line}`, fontFamily: FONT, color: tone.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 56, borderBottom: `1px solid ${tone.line}` }}>
        <div style={{ position: "absolute", right: 16, top: 14, display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 17 }}><div style={{ width: 28, height: 28, borderRadius: 4, background: tone.ink, color: tone.onInk, display: "grid", placeItems: "center", fontSize: 15, fontWeight: 700 }}>M</div>MubinFlow</div>
        <div dir="rtl" style={{ position: "absolute", right: 240, top: 10, width: 640, height: 36, border: `1px solid ${tone.lineStrong}`, borderRadius: 4, display: "flex", alignItems: "center", gap: 10, padding: "0 12px", fontSize: 14, color: tone.ink3 }}><Icon n="search" s={18} c={tone.ink2} />اسأل أو انتقل إلى…</div>
        <div style={{ position: "absolute", left: 24, top: 0, height: 56, display: "flex", alignItems: "center", gap: 20, fontSize: 13 }}><span style={{ width: 36, height: 36, borderRadius: 18, border: `1px solid ${tone.ink}`, display: "grid", placeItems: "center", fontSize: 12 }}>هم</span><span>إخفاء المبالغ</span><span style={{ borderBottom: `2px solid ${tone.ink}`, paddingBottom: 2 }}>English</span></div>
      </div>
      <div style={{ position: "absolute", right: 0, top: 56, bottom: 0, width: 216, borderLeft: `1px solid ${tone.line}`, padding: "12px 8px" }}>
        {rail.map((r, i) => (
          <div key={r} style={{ height: 40, display: "flex", alignItems: "center", gap: 14, padding: "0 14px", borderRadius: 4, fontSize: 15, background: i === 0 ? tone.ink : "transparent", color: i === 0 ? tone.onInk : tone.ink }}>{r}</div>
        ))}
      </div>
      <Rise start={start} style={{ position: "absolute", right: 264, top: 90, width: 520 }}>
        <div style={{ fontSize: 28, fontWeight: 500 }}>اليوم</div>
        <div style={{ fontSize: 13, color: tone.ink2, marginTop: 28 }}>صافي رواتب أكتوبر 2026 · 148 موظفاً</div>
        <div dir="ltr" style={{ marginTop: 14, textAlign: "right" }}><Amt v={933730.94} size={56} weight={300} curSize={22} /></div>
        <div style={{ fontSize: 13, color: tone.ink2, marginTop: 10, display: "flex", gap: 22 }}><span>الإجمالي <span dir="ltr">938,680.94</span></span><span>محجوز <span dir="ltr">25,300.00</span></span><span>في الملف <span dir="ltr">908,430.94</span></span></div>
        <div style={{ marginTop: 18, display: "inline-block", fontSize: 13, borderBottom: `1px solid ${tone.ink}`, paddingBottom: 2 }}>لماذا هذا الرقم</div>
      </Rise>
      <Rise start={start + 12} style={{ position: "absolute", right: 264, top: 380, left: 48, borderTop: `2px solid ${tone.ink}`, display: "flex" }}>
        {[["الموظفون", "148"], ["أجور محجوزة", "25,300.00"], ["وثائق تنتهي، 30 يوماً", "7"], ["طلبات مفتوحة", "11"]].map(([a, v]) => (
          <div key={a} style={{ flex: 1, padding: "16px 0 16px 18px" }}><div style={{ fontSize: 13, color: tone.ink2 }}>{a}</div><div dir="ltr" style={{ fontSize: 28, fontWeight: 300, textAlign: "right", marginTop: 4 }}>{v}</div></div>
        ))}
      </Rise>
    </div>
  );
};

export const CommandSurface: React.FC<{ chars: number; res: number }> = ({ chars, res }) => {
  const tone = useTone();
  const q = "overtime in october".slice(0, chars);
  return (
    <div style={{ width: 860, border: `1px solid ${tone.line}`, background: tone.bg, fontFamily: FONT, color: tone.ink, borderRadius: 4 }}>
      <div style={{ height: 56, display: "flex", alignItems: "center", gap: 14, padding: "0 20px", borderBottom: `2px solid ${tone.ink}`, fontSize: 22 }}>
        <Icon n="search" s={24} c={tone.ink2} />{q}<span style={{ width: 2, height: 26, background: tone.ink, opacity: Math.floor(chars * 1.0) % 2 === 0 ? 1 : 0.2 }} />
        <span style={{ marginLeft: "auto", fontSize: 12, border: `1px solid ${tone.lineStrong}`, borderRadius: 3, padding: "2px 8px", color: tone.ink2 }}>Esc</span>
      </div>
      <div style={{ display: "flex", height: 340, opacity: res }}>
        <div style={{ width: 500, borderRight: `1px solid ${tone.line}` }}>
          {[["ANSWER", [["Overtime in October", "Operations, 212 hours"]]], ["JUMP TO", [["Overtime cost", "Reports"]]], ["DO", [["Review and sign off October pay", "Pay run"]]]].map(([g, items]: any, gi) => (
            <div key={g}>
              <div style={{ fontSize: 12, letterSpacing: "0.04em", color: tone.ink3, padding: "16px 18px 6px" }}>{g}</div>
              {items.map(([a, b]: string[], ii: number) => (
                <div key={a} style={{ padding: "10px 18px", background: gi === 0 ? `rgba(128,124,112,.16)` : "transparent" }}>
                  <div style={{ fontSize: 16 }}>{a}</div><div style={{ fontSize: 13, color: tone.ink2, marginTop: 2 }}>{b}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div style={{ flex: 1, padding: 24, background: tone.tone }}>
          <div style={{ fontSize: 13, color: tone.ink2 }}>Answer</div>
          <div style={{ fontSize: 22, marginTop: 10 }}>Overtime in October</div>
          <div style={{ marginTop: 18 }}><Amt v={18940} size={36} weight={300} curSize={22} /></div>
          <div style={{ fontSize: 13, color: tone.ink2, marginTop: 14, lineHeight: 1.5 }}>Time records closed 27 Oct, 212 h at 1.25. Reads 4 sources.</div>
          <div style={{ marginTop: 20, display: "inline-flex", gap: 10, alignItems: "center", background: tone.ink, color: tone.onInk, padding: "10px 14px", borderRadius: 4, fontSize: 14, fontWeight: 500 }}>Open overtime cost</div>
        </div>
      </div>
      <div style={{ borderTop: `1px solid ${tone.line}`, padding: "12px 18px", fontSize: 12, color: tone.ink2, display: "flex", justifyContent: "flex-end", opacity: res }}>Answers come from your own records, with the source shown.</div>
    </div>
  );
};

export { Shell, NUMS, easeOut };
