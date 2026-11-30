import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FONT, easeOut, easeUI, prog } from "../theme";
import { Amt, Rise, Roll } from "../lib/anim";
import { useTone } from "../lib/scene";
import { Btn, Icon, Link, Mark, Shell } from "./shell";
import { Spine } from "./home";

const TW = [86, 60, 60, 100];
const TP = [0, 86, 146, 206];
const TWU = [64, 26, 32, 80];
const PEOPLE: [string, string, string, string][] = [
  ["AR", "Aisha Rahman", "HR", "Active"], ["OH", "Omar Haddad", "Finance", "Account missing"], ["PN", "Priya Nair", "Finance", "Leave request"],
  ["FM", "Fatima Al Mansoori", "Operations", "Active"], ["SH", "Sara Al Hashimi", "Support", "Account failed"], ["HK", "Hassan Karimi", "Operations", "Active"],
  ["MT", "Mei Lin Tan", "Finance", "Probation"], ["HQ", "Hanan Al Qasimi", "Finance", "Salary change"], ["RK", "Rashid Khan", "Operations", "Leave request"],
  ["NK", "Noura Al Ketbi", "Compliance", "Leaving"], ["DO", "Daniel Okafor", "Engineering", "Offer letter"], ["ZK", "Zainab Khoury", "Support", "Active"],
];

/** People workspace: list and record. `tab` 0..3 selects Overview/Pay/Time/Documents (fractional drives the underline). */
export const PeopleScreen: React.FC<{ start: number; select: number; tab: number; ti: number }> = ({ start, select, tab, ti }) => {
  const tone = useTone();
  const frame = useCurrentFrame();
  const sel = prog(frame, select, 14, easeUI);
  const tabs = ["Overview", "Pay", "Time", "Documents"];
  const content: [string, React.ReactNode, boolean?][][] = [
    [["Basic", <Amt v={14500} size={15} cur={false} decColor={tone.ink3} />], ["Housing and transport", <Amt v={5000} size={15} cur={false} decColor={tone.ink3} />], ["Package, a month", <Amt v={19500} size={15} cur={false} weight={600} decColor={tone.ink3} />, true]],
    [["Next pay", "30 Oct"], ["Net pay", <Amt v={19500} size={15} cur={false} decColor={tone.ink3} />], ["Latest payslip", "September"]],
    [["Annual leave", "18.5 days left"], ["Leave request", "3 to 7 November, waiting"], ["October time", "Closed by Fatima Al Mansoori, 27 Oct"]],
    [["Visa and ID", "Valid to 9 Aug 2027"], ["Offer letter", "Signed 14 Mar 2021"], ["Salary certificate", "Ready to download"]],
  ];
  return (
    <Shell active="People" tabs={["Home", "October pay run", "Priya Nair"]} tab={2} height={900} footer={false}>
      {/* list */}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 400, borderRight: `1px solid ${tone.line}` }}>
        <Rise start={start} style={{ display: "flex", alignItems: "center", padding: "16px 16px 8px", gap: 10 }}>
          <div style={{ fontSize: 17, fontWeight: 600 }}>People <span style={{ fontWeight: 400, color: tone.ink2 }}>148</span></div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 10, fontSize: 13 }}>
            <span style={{ border: `1px solid ${tone.lineStrong}`, borderRadius: 4, padding: "7px 12px" }}>Filter</span>
            <span style={{ background: tone.ink, color: tone.onInk, borderRadius: 4, padding: "7px 12px", display: "flex", gap: 6, alignItems: "center" }}><Icon n="plus" s={14} c={tone.onInk} />New</span>
          </div>
        </Rise>
        <Rise start={start + 3} style={{ display: "flex", gap: 18, padding: "6px 16px 10px", fontSize: 13, color: tone.ink2, borderBottom: `1px solid ${tone.line}` }}>
          <span style={{ color: tone.ink, fontWeight: 500 }}>All 148</span><span>Needs action 5</span><span>Fix 2</span><span>Joining 2</span>
        </Rise>
        {PEOPLE.map(([ab, n, d, st], i) => {
          const isSel = n === "Priya Nair";
          return (
            <Rise key={n} start={start + 6 + i * 3} dy={8} style={{ position: "relative", height: 52, display: "flex", alignItems: "center", gap: 12, padding: "0 16px", borderBottom: `1px solid ${tone.line}`,
              background: isSel ? `rgba(128,124,112,${0.16 * sel})` : "transparent" }}>
              <div style={{ width: 28, height: 28, borderRadius: 14, border: `1px solid ${tone.lineStrong}`, display: "grid", placeItems: "center", fontSize: 11, fontWeight: 600 }}>{ab}</div>
              <div style={{ flex: 1 }}><div style={{ fontSize: 15 }}>{n}</div><div style={{ fontSize: 12, color: tone.ink2 }}>{d}</div></div>
              <div style={{ fontSize: 13, color: st.startsWith("Account") ? tone.warning : tone.ink2 }}>{st.startsWith("Account") && <Mark kind="warn" tone={tone} size={7} />}{st}</div>
            </Rise>
          );
        })}
      </div>
      {/* record */}
      <div style={{ position: "absolute", left: 432, right: 32, top: 24, opacity: sel, transform: `translateX(${(1 - sel) * 24}px)` }}>
        <div style={{ fontSize: 13, color: tone.ink2 }}>People / Everyone / <span style={{ color: tone.ink }}>Priya Nair</span></div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 12 }}>
          <div style={{ fontSize: 32, fontWeight: 500, letterSpacing: "-0.01em" }}>Priya Nair</div>
          <div style={{ marginLeft: 16, fontSize: 13 }}><Mark tone={tone} size={7} />Leave request</div>
          <div style={{ marginLeft: "auto" }}><Btn label="Decide on leave" /></div>
        </div>
        <div style={{ fontSize: 15, color: tone.ink2, marginTop: 8 }}>Senior accountant, Finance. Reports to Khalid Al Suwaidi.</div>
        {[["Joined", "14 Mar 2021"], ["Annual leave", "18.5 days left"], ["Next pay", "30 Oct, AED 19,500.00"], ["Visa and ID", "Valid to 9 Aug 2027"]].map(([a, b], i) => (
          <div key={a} style={{ display: "flex", padding: "14px 0", borderBottom: `1px solid ${tone.line}`, marginTop: i === 0 ? 18 : 0, fontSize: 15 }}>
            <div style={{ width: 156, color: tone.ink2, fontSize: 13, paddingTop: 2 }}>{a}</div><div>{b}</div>
          </div>
        ))}
        <div style={{ display: "flex", marginTop: 36, fontSize: 15, borderBottom: `1px solid ${tone.line}`, position: "relative" }}>
          {tabs.map((t, i) => <div key={t} style={{ width: TW[i], paddingBottom: 12, color: i === ti ? tone.ink : tone.ink2, fontWeight: i === ti ? 500 : 400 }}>{t}</div>)}
          <div style={{ position: "absolute", bottom: -1, height: 2, background: tone.ink, left: interpolate(tab, [0, 1, 2, 3], TP), width: interpolate(tab, [0, 1, 2, 3], TWU) }} />
        </div>
        <div key={ti} style={{ marginTop: 6 }}>
          {content[ti].map(([a, b, strong], i) => (
            <Rise key={a as string} start={0} dy={0} style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", fontSize: 15, borderBottom: strong ? "none" : `1px solid ${tone.line}`, borderTop: strong ? `2px solid ${tone.ink}` : "none", fontWeight: strong ? 600 : 400 }}>
              <span>{a}</span><span style={{ color: strong ? tone.ink : tone.ink }}>{b}</span>
            </Rise>
          ))}
        </div>
      </div>
    </Shell>
  );
};

/** Pay run sign-off screen. */
export const PayRunScreen: React.FC<{ start: number; rollStart: number; rollDur: number; heldAt: number; press?: number; tick?: number; height?: number }> = ({ start, rollStart, rollDur, heldAt, press = 0, tick = 0, height = 1020 }) => {
  const tone = useTone();
  const frame = useCurrentFrame();
  const held = prog(frame, heldAt, 18, easeUI);
  return (
    <Shell active="Pay" tabs={["Home", "October pay run", "Priya Nair"]} tab={1} height={height} footer={false}>
      <div style={{ position: "absolute", left: 48, right: 48, top: 20 }}>
        <Rise start={start} style={{ fontSize: 13, color: tone.ink2 }}>Pay / Pay run / <span style={{ color: tone.ink }}>October 2026</span></Rise>
        <Rise start={start + 3} style={{ display: "flex", alignItems: "baseline", gap: 16, marginTop: 10 }}>
          <div style={{ fontSize: 28, fontWeight: 500, letterSpacing: "-0.01em" }}>Sign off October pay</div>
          <div style={{ fontSize: 13 }}><Mark tone={tone} />Waiting for your sign off</div>
        </Rise>
        <div style={{ marginTop: 22 }}><Spine start={start + 8} w={1128} /></div>
        {/* left: what you are signing */}
        <div style={{ position: "absolute", left: 0, top: 168, width: 700, borderTop: `2px solid ${tone.ink}`, paddingTop: 16 }}>
          <Rise start={start + 24} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>What you are signing</div>
            <div style={{ display: "flex", border: `1px solid ${tone.lineStrong}`, borderRadius: 4, overflow: "hidden", fontSize: 13 }}>
              <span style={{ padding: "6px 14px" }}>Net pay</span><span style={{ padding: "6px 14px", borderLeft: `1px solid ${tone.lineStrong}` }}>Held</span><span style={{ padding: "6px 14px", background: tone.ink, color: tone.onInk }}>In the file</span>
            </div>
          </Rise>
          <Rise start={start + 28} style={{ fontSize: 13, color: tone.ink2, marginTop: 26 }}>Goes to the file, 146 people</Rise>
          <div style={{ marginTop: 8, height: 68, opacity: prog(frame, rollStart - 2, 6) }}><Roll to={908430.94} start={rollStart} dur={rollDur} size={56} weight={300} /></div>
          <Rise start={start + 34} style={{ display: "flex", justifyContent: "space-between", padding: "16px 0 14px", borderBottom: `1px solid ${tone.line}`, marginTop: 14 }}>
            <div><div style={{ fontSize: 15 }}>Net pay for 148 people</div><div style={{ fontSize: 13, color: tone.ink2, marginTop: 3 }}>September was AED 926,410.18, a rise of AED 7,320.76</div></div>
            <Amt v={933730.94} size={15} />
          </Rise>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 0 14px", borderBottom: `2px solid ${tone.ink}`, background: `rgba(128,124,112,${0.14 * held})`, margin: "0 -10px", paddingInline: 10 }}>
            <div><div style={{ fontSize: 15 }}>Held back</div><div style={{ fontSize: 13, color: tone.ink2, marginTop: 3 }}>2 people have no valid payment account</div></div>
            <Amt v={-25300} size={15} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 0", fontSize: 17, fontWeight: 600 }}>
            <div>Goes to the file</div><Amt v={908430.94} size={17} weight={600} />
          </div>
          <div style={{ opacity: held, transform: `translateY(${(1 - held) * 10}px)`, marginTop: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}><Mark kind="warn" tone={tone} />Fix 2</div>
            {[["Omar Haddad", "Payment account missing", 14500], ["Sara Al Hashimi", "Account failed the check", 10800]].map(([a, b, v]) => (
              <div key={a as string} style={{ display: "flex", justifyContent: "space-between", padding: "11px 0", borderBottom: `1px solid ${tone.line}` }}>
                <div><div style={{ fontSize: 15 }}>{a}</div><div style={{ fontSize: 13, color: tone.ink2 }}>{b}</div></div><Amt v={v as number} size={15} cur={false} decColor={tone.ink2} />
              </div>
            ))}
          </div>
        </div>
        {/* right: next step */}
        <div style={{ position: "absolute", left: 760, top: 168, width: 368, borderTop: `2px solid ${tone.ink}`, paddingTop: 16 }}>
          <Rise start={start + 30} style={{ fontSize: 13, color: tone.ink2 }}>Your next step</Rise>
          <Rise start={start + 34} style={{ fontSize: 22, lineHeight: 1.25, marginTop: 14 }}>Sign off and send to Finance for release</Rise>
          <Rise start={start + 38} style={{ fontSize: 15, color: tone.ink2, marginTop: 14, lineHeight: 1.45 }}>AED 908,430.94 goes to 146 people. The 2 held payments wait for their payment accounts.</Rise>
          <Rise start={start + 42} style={{ fontSize: 13, color: tone.ink2, marginTop: 14, lineHeight: 1.45 }}>You sign off now, then Khalid Rahman in Finance releases the file. Nobody can do both.</Rise>
          <Rise start={start + 46} style={{ marginTop: 18, border: `1px solid ${tone.ink}`, borderRadius: 4, padding: 14, display: "flex", gap: 12, fontSize: 15, lineHeight: 1.35 }}>
            <div style={{ width: 20, height: 20, border: `2px solid ${tone.ink}`, borderRadius: 3, flex: "none", display: "grid", placeItems: "center", background: tick > 0.5 ? tone.ink : "transparent" }}>{tick > 0.5 && <Icon n="check" s={14} c={tone.onInk} />}</div>
            I reviewed the 6 changes and the 2 held payments
          </Rise>
          <Rise start={start + 50} style={{ marginTop: 16 }}><Btn label="Sign off pay run" arrow press={press} style={{ width: "100%", justifyContent: "center", boxSizing: "border-box", opacity: 0.35 + tick * 0.65 }} /></Rise>
          <Rise start={start + 54} style={{ fontSize: 13, color: tone.ink2, marginTop: 14, lineHeight: 1.45 }}>Signing off is recorded with your name and the time. You can still stop it before Finance releases the file.</Rise>
        </div>
      </div>
    </Shell>
  );
};

export { Link };
