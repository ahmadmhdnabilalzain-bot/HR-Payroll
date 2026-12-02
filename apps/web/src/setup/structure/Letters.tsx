import type { Fils } from "@payroll/engine";
import { useState, type ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import type { StructureData } from "./data";
import s from "./structure.module.css";
import { NotFound } from "./ui";

// i18n-ok: purposes and addressee are the letter's own English wording
const PURPOSES = ["a bank account", "a rental contract",
  "a visa application", "a loan application"];

export function LettersList(p: { d: StructureData }) {
  const { t } = useLocale();
  return (
    <FilterList title={t("swSetup.ltTitle")}
      lede={t("swSetup.ltLede")}
      rows={p.d.letters} rowKey={(x) => x.id}
      rowHref={(x) => hrefOf("setup", "structure", "letters", x.id)}
      searchText={(x) => x.name}
      columns={[
        { key: "n", label: t("swSetup.ltColLetter"), render: (x) => x.name },
        { key: "u", label: t("swSetup.ltColUsed"),
          render: (x) => x.display.usage },
        { key: "s", label: t("swSetup.shSigned"),
          render: (x) => x.signedBy }]}
      empty={t("swSetup.ltEmpty")} />
  );
}

/** The salary sentence carries money: show it through Money. */
function Filled(p: { text: string; salary: Fils }) {
  const parts: ReactNode[] = [];
  const re = /AED [\d,]+\.\d{2}/g;
  let at = 0;
  for (const m of p.text.matchAll(re)) {
    parts.push(p.text.slice(at, m.index));
    parts.push(<Money key={m.index} value={p.salary} size="sm"
      tween={false} />);
    at = m.index + m[0].length;
  }
  parts.push(p.text.slice(at));
  return (
    <Card variant="flat" informational pad="lg">
      <p className={s.paper}>{parts}</p>
    </Card>
  );
}

function Preview(p: { d: StructureData; id: string }) {
  const { d } = p;
  const { t } = useLocale();
  const [who, setWho] = useState(d.people[0]!.id);
  const [purpose, setPurpose] = useState(PURPOSES[0]!);
  const [to, setTo] = useState("The Embassy of Sample Land"); // i18n-ok: sample
  const person = d.people.find((x) => x.id === who)!;
  return (
    <div className={s.section}>
      <Card container pad="md">
        <div className={s.controls}>
          <label className={s.field}>{t("swSetup.shPerson")}
            <select value={who} onChange={(e) => setWho(e.target.value)}>
              {d.people.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>))}
            </select>
          </label>
          <label className={s.field}>{t("swSetup.ltFor")}
            <select value={purpose}
              onChange={(e) => setPurpose(e.target.value)}>
              {PURPOSES.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
          <label className={s.field}>{t("swSetup.ltAddressed")}
            <input value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
      </Card>
      <Filled text={d.render(p.id, who, purpose, to)}
        salary={person.salary} />
      <p className={s.note}>
        {t("swSetup.ltPreviewOnly")}
      </p>
    </div>
  );
}

export function LetterRecord(p: { d: StructureData; id: string;
  tab: string; onTab(t: string): void }) {
  const { t } = useLocale();
  const lt = p.d.letters.find((x) => x.id === p.id);
  if (lt === undefined) return <NotFound back={hrefOf("setup",
    "structure", "letters")} label={t("swSetup.ltTitle")} />;
  return (
    <RecordTabs title={lt.name}
      lede={t("swSetup.ltRecordLede")}
      back={{ label: t("swSetup.ltTitle"),
        href: hrefOf("setup", "structure", "letters") }}
      stats={[{ label: t("swSetup.ltIssued"), value: String(lt.issued) },
        { label: t("swSetup.ltWaiting"), value: String(lt.waiting) }]}
      tab={p.tab || "preview"} onTab={p.onTab}
      tabs={[
        { id: "preview", label: t("swSetup.shPreview"),
          render: () => <Preview d={p.d} id={lt.id} /> },
        { id: "wording", label: t("swSetup.ltWording"), render: () => (
          <div className={s.section}>
            <Card informational pad="md">
              <KeyValues items={[{ label: t("swSetup.shSigned"),
                value: lt.signedBy },
                { label: t("swSetup.ltFilledIn"),
                  value: lt.fields.join(", ") }]} />
            </Card>
            <Card variant="flat" informational pad="lg">
              <p className={s.paper}>{lt.body}</p>
            </Card>
          </div>) },
      ]} />
  );
}
