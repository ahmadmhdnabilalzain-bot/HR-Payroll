import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { PageHead } from "../../ui/templates";
import { isHr, readsShared, readsSharedTotals } from "./access";
import { DraftBoard } from "./DraftBoard";
import { startDraft } from "./merge";
import { Nav } from "./Nav";
import { Closed, href } from "./parts";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";

/** `#/intel/merge[/<draft>]`: HR's private structure drafts. */
export function OrgMerge(p: { draftId?: string | undefined }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const { seed, intel, who, run, asOf } = useIntel();
  const [name, setName] = useState("");
  if (!state.intel.flags["intel.org-merge"]) return <Closed off />;
  if (!isHr(who)) return <Closed off={false} />;
  const draft = intel.drafts.find((d) => d.id === p.draftId);
  if (p.draftId !== undefined && draft === undefined) {
    return <Closed off={false} />;
  }
  if (draft !== undefined) {
    return (
      <section className={s.page} aria-labelledby="om-h">
        <PageHead id="om-h" title={draft.name}
          lede={t("swIntelGov.omDraftLede")}
          back={{ label: t("swIntelGov.navSandbox"), href: href("merge") }}
          actions={<button type="button"
            className={`${b.btn} ${b.secondary}`}
            onClick={() => { run({ op: "delete", draftId: draft.id },
              t("swIntelGov.omDeleted")); location.hash = href("merge"); }}>
            {t("swIntelGov.omDelete")}</button>} />
        <Nav current="merge" />
        <Card variant="flat" informational pad="sm">
          <p className={s.infoText}>{t("swIntelGov.omPrivate")}</p>
        </Card>
        <DraftBoard draft={draft} mode="edit" />
      </section>
    );
  }
  const start = (): void => {
    const id = `draft-${String(intel.nextDraft)}`;
    run({ op: "draft-new", name, on: asOf, ...startDraft(seed) },
      t("swIntelGov.omStarted"));
    setName("");
    location.hash = href("merge", id);
  };
  return (
    <section className={s.page} aria-labelledby="om-h">
      <PageHead id="om-h" title={t("swIntelGov.navSandbox")}
        lede={t("swIntelGov.omLede")} />
      <Nav current="merge" />
      <Card variant="flat" informational pad="sm">
        <p className={s.infoText}>{t("swIntelGov.omPrivate")}</p>
      </Card>
      <Card as="section" labelledBy="om-start" pad="md" container>
        <SectionHeader level={2} id="om-start"
          title={t("swIntelGov.omStart")} />
        <form className={s.form} aria-label={t("swIntelGov.omStart")}
          onSubmit={(e) => { e.preventDefault(); start(); }}>
          <label className={s.field}><span>{t("swIntelGov.omName")}</span>
            <input className={s.input} value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("swIntelGov.omExample")} />
          </label>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {t("swIntelGov.omFromLive")}</button>
          </div>
        </form>
      </Card>
      <Card as="section" labelledBy="om-yours" pad="md" container>
        <SectionHeader level={2} id="om-yours"
          title={t("swIntelGov.omYours")} />
        {intel.drafts.length === 0 ? (
          <p className={s.muted}>{t("swIntelGov.lawNoDrafts")}</p>) : (
          <ul className={s.lines}>
            {intel.drafts.map((d) => (
              <li key={d.id} className={s.line}>
                <a href={href("merge", d.id)}>{d.name}</a>
                <StatusChip tone={d.shared ? "info" : "neutral"}>
                  {d.shared
                    ? t("swIntelGov.omSharedRo") : t("swIntelGov.omPrivateTag")}
                </StatusChip>
              </li>))}
          </ul>)}
      </Card>
    </section>
  );
}

/**
 * `#/intel/merge-shared[/<draft>]`: drafts HR has shared. The General
 * manager reads them in full, with no controls; the chairman's board
 * reads totals only.
 */
export function SharedDrafts(p: { draftId?: string | undefined }) {
  const { t } = useLocale();
  const { state } = useDemo();
  const { intel, who } = useIntel();
  if (!state.intel.flags["intel.org-merge"]) return <Closed off />;
  if (!readsShared(who)) return <Closed off={false} />;
  const totals = readsSharedTotals(who);
  const shared = intel.drafts.filter((d) => d.shared);
  const draft = shared.find((d) => d.id === p.draftId);
  if (p.draftId !== undefined && draft === undefined) {
    return <Closed off={false} />;
  }
  return (
    <section className={s.page} aria-labelledby="sd-h">
      <PageHead id="sd-h" title={draft?.name ?? t("swIntelGov.omSharedTitle")}
        lede={totals ? t("swIntelGov.omTotalsLede")
          : t("swIntelGov.omReadLede")}
        back={draft === undefined ? undefined
          : { label: t("swIntelGov.navShared"),
            href: href("merge-shared") }} />
      <Nav current="merge-shared" />
      <Card variant="flat" informational pad="sm">
        <p className={s.infoText}>{t("swIntelGov.omDraftNote")}</p>
      </Card>
      {draft !== undefined ? (
        <DraftBoard draft={draft} mode={totals ? "totals" : "read"} />
      ) : shared.length === 0 ? (
        <p className={s.muted}>{t("swIntelGov.omNothing")}</p>) : (
        <Card pad="sm" container>
          <ul className={s.lines}>
            {shared.map((d) => (
              <li key={d.id} className={s.line}>
                <a href={hrefOf("intel", "merge-shared", d.id)}>{d.name}</a>
                <StatusChip tone="neutral">{t("swIntelGov.omReadOnly")}
                </StatusChip>
              </li>))}
          </ul>
        </Card>)}
    </section>
  );
}
