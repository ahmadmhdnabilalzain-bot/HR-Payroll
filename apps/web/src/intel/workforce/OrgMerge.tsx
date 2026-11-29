import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { PageHead } from "../../ui/templates";
import { isHr, readsShared, readsSharedTotals } from "./access";
import { DraftBoard } from "./DraftBoard";
import { startDraft } from "./merge";
import { Nav } from "./Nav";
import { Closed, href } from "./parts";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";

const PRIVATE_NOTE = "A private draft. It never touches live data: the " +
  "live organisation chart, contracts and pay do not change. Only HR, " +
  "and the General manager once you share it, can see it; the chairman " +
  "sees totals only.";

/** `#/intel/merge[/<draft>]`: HR's private structure drafts. */
export function OrgMerge(p: { draftId?: string | undefined }) {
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
          lede={"Drag a person to another unit, or use the Move to menu. " +
            "Mark posts redundant to see the cost, the Emiratisation " +
            "effect and the conflicts."}
          back={{ label: "Structure sandbox", href: href("merge") }}
          actions={<button type="button"
            className={`${b.btn} ${b.secondary}`}
            onClick={() => { run({ op: "delete", draftId: draft.id },
              "Draft deleted."); location.hash = href("merge"); }}>
            Delete this draft</button>} />
        <Nav current="merge" />
        <p className={s.note}>{PRIVATE_NOTE}</p>
        <DraftBoard draft={draft} mode="edit" />
      </section>
    );
  }
  const start = (): void => {
    const id = `draft-${String(intel.nextDraft)}`;
    run({ op: "draft-new", name, on: asOf, ...startDraft(seed) },
      "Draft started from the live structure.");
    setName("");
    location.hash = href("merge", id);
  };
  return (
    <section className={s.page} aria-labelledby="om-h">
      <PageHead id="om-h" title="Structure sandbox"
        lede={"Try a new structure on a copy: move departments and roles, " +
          "see duplicate roles, the cost of each redundancy, the " +
          "Emiratisation effect and the conflicts, before anything real " +
          "changes."} />
      <Nav current="merge" />
      <p className={s.note}>{PRIVATE_NOTE}</p>
      <form className={`${s.card} ${s.form}`} aria-label="Start a draft"
        onSubmit={(e) => { e.preventDefault(); start(); }}>
        <h2 className={s.cardTitle}>Start a draft</h2>
        <label className={s.field}><span>Name of the draft</span>
          <input className={s.input} value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="For example: Retail and operations together" />
        </label>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            Start from the live structure</button>
        </div>
      </form>
      <div className={s.section}>
        <h2 className={s.h2}>Your drafts</h2>
        {intel.drafts.length === 0 ? (
          <p className={s.muted}>No drafts yet.</p>) : (
          <ul className={s.list}>
            {intel.drafts.map((d) => (
              <li key={d.id} className={s.item}>
                <a href={href("merge", d.id)}>{d.name}</a>
                <span className={s.mark}>{d.shared
                  ? "Shared read-only" : "Private"}</span>
              </li>))}
          </ul>)}
      </div>
    </section>
  );
}

/**
 * `#/intel/merge-shared[/<draft>]`: drafts HR has shared. The General
 * manager reads them in full, with no controls; the chairman's board
 * reads totals only.
 */
export function SharedDrafts(p: { draftId?: string | undefined }) {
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
      <PageHead id="sd-h" title={draft?.name ?? "Shared structure drafts"}
        lede={totals ? "Totals only: units, headcount and cost. No person " +
          "is named here." : "Read-only. HR owns the draft and can change " +
          "or take it back."}
        back={draft === undefined ? undefined : { label: "Shared drafts",
          href: href("merge-shared") }} />
      <Nav current="merge-shared" />
      <p className={s.note}>A draft, not a decision: the live organisation
        is unchanged.</p>
      {draft !== undefined ? (
        <DraftBoard draft={draft} mode={totals ? "totals" : "read"} />
      ) : shared.length === 0 ? (
        <p className={s.muted}>Nothing has been shared with you.</p>) : (
        <ul className={s.list}>
          {shared.map((d) => (
            <li key={d.id} className={s.item}>
              <a href={hrefOf("intel", "merge-shared", d.id)}>{d.name}</a>
              <span className={s.mark}>Read-only</span>
            </li>))}
        </ul>)}
    </section>
  );
}
