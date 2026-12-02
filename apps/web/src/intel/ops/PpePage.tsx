import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey, T } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { isOffice, mayAct } from "./access";
import { expiryFor, kitItems, reorders, stockRows, visibleKit, type KitItem }
  from "./ppe";
import { addDaysIso } from "./source";
import { Empty } from "../../ui/templates";
import { Basis, Page, Pill, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";
import { Card, SectionHeader } from "../../ui/kit";

const STATE: Record<KitItem["state"], MessageKey> = {
  held: "swIntelOps.ppeStateHeld", expiring: "swIntelOps.ppeStateExpiring",
  expired: "swIntelOps.ppeStateExpired",
  returned: "swIntelOps.ppeStateReturned" };

function kitState(mine: readonly KitItem[], t: T) {
  const n = (k: KitItem["state"]): number =>
    mine.filter((i) => i.state === k).length;
  if (n("expired") > 0) {
    return { word: t("swW2B.ppeExpiredN", { n: String(n("expired")) }),
      tone: "danger" as const };
  }
  if (n("expiring") > 0) {
    return { word: t("swW2B.ppeExpiringN", { n: String(n("expiring")) }),
      tone: "warning" as const };
  }
  return { word: t("swW2B.ppeAllInDate"), tone: "success" as const };
}

/**
 * `#/intel/ppe` (Kit and uniform; My kit for a person): what was issued,
 * stock, reorders before expiry, returns. A field module: off for a bank
 * or insurer unless HR switches it on. It records and reminds, and
 * does not say what the law requires.
 */
export function PpePage() {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const all = kitItems(c);
  const mine = visibleKit(c, all);
  const office = isOffice(c.viewer) || c.viewer.role === "manager";
  const can = mayAct(c.viewer);
  const orders = office ? reorders(c) : [];
  const stock = office ? stockRows(c) : [];
  const gone = mine.filter((i) => i.notReturned);
  return (
    <Page id="intel-ppe" title={office ? t("swIntelOps.ppeTitleOffice")
      : t("swIntelOps.ppeTitleMine")}
      state={kitState(mine, t)}
      lede={t("swIntelOps.ppeLede")}>
      <Strip items={[[t("swIntelOps.ppeStripHeld"), mine.filter((i) =>
        i.state !== "returned").length],
      [t("swIntelOps.ppeStripExpiring", { days: String(c.set.reorderDays) }),
        mine.filter((i) => i.state === "expiring").length],
      [t("swIntelOps.ppeStateExpired"), mine.filter((i) =>
        i.state === "expired").length],
      [t("swIntelOps.ppeStripGone"), gone.length]]} />
      {office && orders.length > 0 && (
        <Card as="section" labelledBy="ppe-re">
          <SectionHeader level={2} id="ppe-re"
            title={t("swIntelOps.ppeReorders")} />
          <ul className={s.list}>
            {orders.map((o) => (
              <Card as="li" variant="flat" pad="md" key={o.key}>
                <div className={s.cardHead}>
                  <strong>{t("swIntelOps.ppeReorderRow", { count: String(
                    o.count), type: o.typeName, size: o.size })}</strong>
                  <span className={s.meta}>{t("swIntelOps.ppeSoonest",
                    { date: o.soonest })}</span>
                </div>
                {o.booked ? <p role="status">
                  {t("swIntelOps.ppeReorderBooked")}</p>
                  : can && (
                    <button type="button" className={`${b.btn} ${b.primary}`}
                      onClick={() => act.book({
                        title: t("swIntelOps.ppeReorderTitle",
                        { count: String(o.count), type: o.typeName,
                          size: o.size }),
                      assigneeId: c.d.people.personas().hrId,
                      dueDate: addDaysIso(c.asOf, 7),
                      note: t("swIntelOps.ppeReorderNote",
                        { date: o.soonest }) }, (taskId) => ({
                        kind: "ppe-order", key: o.key, taskId }),
                      t("swIntelOps.ppeReorderBooked"))}>
                      {t("swIntelOps.ppeReorderBtn")}</button>)}
              </Card>))}
          </ul>
        </Card>)}
      <Card as="section" labelledBy="ppe-held">
        <SectionHeader level={2} id="ppe-held"
          title={t("swIntelOps.cmnIssued")} />
        <ul className={s.list} aria-label={t("swIntelOps.ppeIssuedAria")}>
          {mine.map((i) => <Item key={i.id} i={i} can={can && office} />)}
          {mine.length === 0 && (
            <li><Empty compact title={t("swW2B.ppeNothingTitle")} /></li>
          )}
        </ul>
      </Card>
      {office && <Stock rows={stock} />}
      {office && can && <Issue />}
      <Basis>{t("swIntelOps.ppeBasis",
        { days: String(c.set.reorderDays) })}</Basis>
    </Page>
  );
}

function Item(p: { i: KitItem; can: boolean }) {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const i = p.i;
  return (
    <Card as="li" variant="flat" pad="md">
      <div className={s.cardHead}>
        <strong>{t("swIntelOps.ppeItemTitle",
          { type: i.typeName, size: i.size })}</strong>
        <Pill strong={i.state === "expired"}>{i.notReturned
          ? t("swIntelOps.ppeNotReturned") : t(STATE[i.state])}</Pill>
      </div>
      <p className={s.meta}>{i.state === "returned"
        ? t("swIntelOps.ppeMetaDone", { name: c.name(i.employeeId),
          on: i.issuedOn, exp: i.expiresOn })
        : i.daysLeft < 0 ? t("swIntelOps.ppeMetaAgo",
          { name: c.name(i.employeeId), on: i.issuedOn, exp: i.expiresOn,
            n: String(-i.daysLeft) })
          : t("swIntelOps.ppeMetaIn", { name: c.name(i.employeeId),
            on: i.issuedOn, exp: i.expiresOn,
            n: String(i.daysLeft) })}</p>
      {p.can && i.state !== "returned" && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => act.log({ kind: "ppe-return", issueId: i.id },
            t("swIntelOps.ppeReturnedToast"))}>
          {t("swIntelOps.ppeMarkReturned")}</button>)}
    </Card>
  );
}

function Stock(p: { rows: ReturnType<typeof stockRows> }) {
  const { t } = useLocale();
  return (
    <Card as="section" labelledBy="ppe-stock">
      <SectionHeader level={2} id="ppe-stock"
        title={t("swIntelOps.ppeStock")} />
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">
            {t("swIntelOps.ppeStockCaption")}</caption>
          <thead><tr><th scope="col">{t("swIntelOps.cmnItem")}</th>
            <th scope="col">{t("swIntelOps.cmnSize")}</th>
            <th scope="col">{t("swIntelOps.ppeColOnHand")}</th>
            <th scope="col">{t("swIntelOps.ppeColNeeded")}</th>
            <th scope="col">{t("swIntelOps.ppeColShort")}</th></tr></thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={r.key}><td>{r.typeName}</td><td>{r.size}</td>
                <td>{r.onHand}</td><td>{r.needed}</td>
                <td>{r.shortBy}</td></tr>))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Issue() {
  const c = useOps();
  const act = useAct();
  const { t } = useLocale();
  const people = c.viewer.role === "manager"
    ? c.staff.filter((p) => c.viewer.reports.has(p.id)) : c.staff;
  const types = c.d.intelOps.itemTypes;
  const [who, setWho] = useState(people[0]?.id ?? "");
  const [typeId, setTypeId] = useState(types[0]?.id ?? "");
  const type = types.find((k) => k.id === typeId);
  const [size, setSize] = useState("");
  const useSize = size !== "" && type?.sizes.includes(size) === true
    ? size : type?.sizes[0] ?? "";
  return (
    <Card as="section" labelledBy="ppe-issue">
      <SectionHeader level={2} id="ppe-issue"
        title={t("swIntelOps.ppeIssueHead")} />
      <div className={s.row}>
        <label className={s.field}><span>{t("swIntelOps.ppeTo")}</span>
          <select className={s.input} value={who}
            onChange={(e) => setWho(e.target.value)}>
            {people.map((p) => (
              <option key={p.id} value={p.id}>{p.name.en}</option>))}
          </select></label>
        <label className={s.field}><span>{t("swIntelOps.cmnItem")}</span>
          <select className={s.input} value={typeId}
            onChange={(e) => { setTypeId(e.target.value); setSize(""); }}>
            {types.map((k) => (
              <option key={k.id} value={k.id}>{k.name}</option>))}
          </select></label>
        <label className={s.field}><span>{t("swIntelOps.cmnSize")}</span>
          <select className={s.input} value={useSize}
            onChange={(e) => setSize(e.target.value)}>
            {(type?.sizes ?? []).map((z) => (
              <option key={z} value={z}>{z}</option>))}
          </select></label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={who === "" || type === undefined}
          onClick={() => act.log({ kind: "ppe-issue",
            issueId: act.nextId("iss"), employeeId: who, typeId,
            size: useSize, issuedOn: c.asOf,
            expiresOn: expiryFor(c, typeId, c.asOf) },
          t("swIntelOps.ppeIssuedToast"))}>
          {t("swIntelOps.ppeIssueBtn")}</button>
      </div>
    </Card>
  );
}
