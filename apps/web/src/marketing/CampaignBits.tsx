import type { ReactNode } from "react";
import type { Channel, CampaignState, MktCampaign } from "./model";
import { fillTemplate, OPT_OUT_AR, OPT_OUT_EN } from "./calc";
import { Pill } from "./bits";
import type { Mkt } from "./useMarketing";
import s from "./marketing.module.css";
import c from "./marketing-campaigns.module.css";

/** The state of a campaign as a pill (sent reads as done). */
export function StatePill(p: { mkt: Mkt; state: CampaignState }) {
  const kind = p.state === "sent" ? "won"
    : p.state === "cancelled" ? "lost" : undefined;
  return <Pill {...(kind === undefined ? {} : { kind })}>
    {p.mkt.say(`core.cs.${p.state}`)}</Pill>;
}

export const channelWord = (m: Mkt, ch: Channel): string =>
  m.say(`core.ch.${ch}`);

/** "E-mail" or "Social post, LinkedIn". */
export function channelLine(m: Mkt, x: MktCampaign): string {
  const ch = channelWord(m, x.channel);
  return x.platform === "" ? ch : `${ch}, ${m.say(`core.pl.${x.platform}`)}`;
}

/** The audience's name for a campaign row or page. */
export function audienceName(m: Mkt, x: MktCampaign): string {
  if (x.channel === "social") return m.say("cmp.aud.social");
  const seg = m.w.segments.find((y) => y.id === x.segmentId);
  return seg === undefined ? m.say("cmp.aud.unset") : m.name(seg);
}

/** A figure tile: a label and a value (often wrapped in Explainable). */
export function Tile(p: { label: string; children: ReactNode;
  note?: string | undefined }) {
  return (
    <li className={s.tile}>
      <span className={c.tileLabel}>{p.label}</span>
      <span className={s.tileNum}>{p.children}</span>
      {p.note === undefined ? null
        : <span className={s.muted}>{p.note}</span>}
    </li>
  );
}

/** A message as a sample person would see it, with the opt-out line. */
export function Preview(p: { mkt: Mkt; channel: Channel; subject: string;
  body: string; bodyAr: string }) {
  const { say } = p.mkt;
  const who = { name: say("cmp.pv.sampleName"),
    company: say("cmp.pv.sampleCompany") };
  const optOut = p.channel !== "social";
  const block = (lang: "en" | "ar", text: string): ReactNode => (
    <div className={c.msg} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}
      data-testid={`preview-${lang}`}>
      <strong>{say(lang === "ar" ? "cmp.pv.ar" : "cmp.pv.en")}</strong>
      {text.trim() === ""
        ? <p className={s.muted}>{say(lang === "ar" ? "cmp.pv.noArabic"
          : "cmp.pv.empty")}</p>
        : <p className={c.msgBody}>{fillTemplate(text, who)}</p>}
      {optOut && text.trim() !== "" && (
        <p className={s.muted}>{lang === "ar" ? OPT_OUT_AR
          : OPT_OUT_EN}</p>)}
    </div>
  );
  return (
    <section className={s.panel} aria-label={say("cmp.pv.title")}>
      <h2 className={s.h2}>{say("cmp.pv.title")}</h2>
      <p className={s.muted}>{say("cmp.pv.sample", who)}</p>
      {p.channel === "email" && (
        <p><strong>{say("cmp.pv.subject")}: </strong>
          {p.subject.trim() === "" ? say("cmp.pv.empty")
            : fillTemplate(p.subject, who)}</p>)}
      <div className={c.msgs}>
        {block("en", p.body)}
        {block("ar", p.bodyAr)}
      </div>
      {!optOut && <p className={s.muted}>{say("cmp.pv.noOptOut")}</p>}
    </section>
  );
}
