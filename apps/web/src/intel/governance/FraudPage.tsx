import { FRAUD_NOTE, FRAUD_TIER_WORD } from "../../demo/data/governance";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import { Empty } from "../../ui/templates";
import { gate, viewerOf } from "./access";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { findingRows, namedIn } from "./model";
import { findingItemId } from "./ids";
import s from "./gov.module.css";
import { Card, StatusChip } from "../../ui/kit";

/**
 * `#/intel/fraud`: payroll records that need a person's look, ranked,
 * each with its basis (spec 1). Wording is "needs checking". A finding
 * that names the viewer is not shown to them: someone else reviews it.
 */
export function FraudPage() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "fraud");
  if (g !== "ok") return <NotOpen off={g === "off"} />;
  const rows = findingRows(data, state)
    .filter((r) => !namedIn(r.f, v.me));
  const open = rows.filter((r) => r.done === null);
  const name = (id: string): string => data.employee(id).name.en;
  return (
    <GovPage id="fraud-h" title={t("swIntelGov.fraudTitle")}
      state={open.length > 0 ? { word: t("swW2B.fraudToCheck",
        { n: String(open.length) }), tone: "warning" }
        : { word: t("swW2B.fraudAllSettled"), tone: "success" }}
      lede={t("swIntelGov.fraudLede")}
      back={{ label: t("swIntelGov.govName"), href: govHref() }}>
      <Strip items={[[t("swIntelGov.fraudNeeds"), open.length],
        [t("swIntelGov.fraudSettled"), rows.length - open.length]]} />
      <Card variant="tinted" informational pad="none">
        <p className={s.note}>{FRAUD_NOTE}</p>
      </Card>
      <Block id="fraud-list" title={t("swIntelGov.fraudRanked")}>
        {rows.length === 0 ? <Empty compact
          title={t("swW2B.fraudNoneTitle")}
          why={t("swW2B.fraudNoneWhy")} /> : (
          <ul className={s.list}>
            {rows.map(({ f, done }) => (
              <Card as="li" variant="flat" pad="md" key={f.id}>
                <div className={s.cardHead}>
                  <h3 className={s.cardTitle}>
                    <a href={itemHref("gov", findingItemId(f.id))}>
                      {f.title}</a>
                  </h3>
                  <span className={s.row}>
                    <StatusChip tone={f.tier === "first" ? "attention"
                      : "neutral"} quiet>{FRAUD_TIER_WORD[f.tier]}</StatusChip>
                    <StatusChip tone={done === null ? "attention"
                      : "positive"}>
                      {done === null ? t("swIntelGov.fraudNeeds")
                        : t("swIntelGov.fraudSettled")}
                    </StatusChip>
                  </span>
                </div>
                <p className={s.muted}>{f.people.map(name).join(" and ")}
                  {" · "}{f.ref}</p>
                <ul className={s.basis}>
                  {f.basis.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </Card>
            ))}
          </ul>)}
      </Block>
      <SceneNote />
    </GovPage>
  );
}
