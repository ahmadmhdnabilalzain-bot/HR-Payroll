import { useLocale } from "../../i18n/LocaleProvider";
import { useRef } from "react";
import { useFlip } from "../../demo/motion";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { Card, SectionHeader } from "../../ui/kit";
import { Empty, FilterList, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { Outside } from "../team/common";
import { useUi } from "../../time/uiWords";
import { packCount, waitingFor, type EsignRow } from "./model";
import { PaperRow, type PaperKind } from "./PaperRow";
import { useEsign, useSigner, type Signer } from "./Sign";
import s from "./esign.module.css";
import { E } from "./words";

/**
 * `#/people/esign/<screen>`: signing profiles (who is registered),
 * signing links (one per new person or candidate) and a link's own
 * page, where that person reads and signs on their phone. The link
 * page is open to whoever holds the link (the registry lets every
 * role in); the lists are for HR, the General manager and IT.
 */
export function Esign(p: { rest: string[] }) {
  const { state } = useDemo();
  const [screen, key] = p.rest;
  if (screen === "link") {
    return key === undefined ? <LinkHelp /> : <LinkPage k={key} />;
  }
  if (state.role !== "hr" && state.role !== "gm" && state.role !== "it") {
    return <Outside />;
  }
  if (screen === "profiles") return <Profiles />;
  if (screen === "links") return <Links />;
  return <Outside />;
}

export const linkHref = (key: string): string =>
  hrefOf("people", "esign", "link", key);

function Profiles() {
  const { world } = useEsign();
  const { t: tr } = useLocale();
  const { data } = useDemo();
  return (
    <FilterList title={E.profiles} lede={E.profilesLede}
      rows={world.profiles} rowKey={(r) => r.key}
      searchText={(r) => `${r.name} ${r.role} ${r.email}`}
      rowHref={(r) => r.source === "staff" && data.people.person(r.key) !== null
        ? hrefOf("people", r.key) : linkHref(r.key)}
      segments={[
        { id: "all", label: E.all, match: () => true },
        { id: "new", label: tr("swPeopleRest.esNewPeople"), match: (r) =>
          r.source !== "staff" },
      ]}
      columns={[
        { key: "p", label: E.person, render: (r) => (
          <span className={s.section}><span>{r.name}</span>
            <small className={s.muted}>{r.role}</small></span>) },
        { key: "e", label: E.email, render: (r) => r.email },
        { key: "s", label: E.style, render: (r) => (
          <span className={s.section}>
            <span className={s.script} data-style={r.style}>{r.name}</span>
            <small className={s.muted}>{r.style}</small></span>) },
        { key: "r", label: E.registered, render: (r) => (
          <span className={s.section}><span>{r.display.registered}</span>
            <small className={s.muted}>{r.display.source}</small></span>) },
        { key: "c", label: E.consent, render: (r) =>
          r.consentOn.display },
      ]}
      empty={E.nothing} />
  );
}

interface LinkRow { key: string; name: string; text: string }

function Links() {
  const { t: tr } = useLocale();
  const { world, rows } = useEsign();
  const packs: LinkRow[] = world.packs.map((p) => {
    const n = packCount(rows, p);
    return { key: p.key, name: p.name, text: world.closed.has(p.key)
      ? E.packClosed : E.pack(n.signed, n.total) };
  });
  const candidates: LinkRow[] = rows.flatMap((r) => {
    const x = r.progress.next;
    return x?.party === "candidate" && !packs.some((p) =>
      p.key === x.personId) ? [{ key: x.personId, name: x.name,
      text: `${r.doc.title}: ${r.progress.word}` }] : [];
  });
  return (
    <FilterList title={tr("swPeopleRest.esLinksTitle")}
      lede={tr("swPeopleRest.esLinksLede")}
      rows={[...packs, ...candidates]} rowKey={(r) => r.key}
      searchText={(r) => r.name} rowHref={(r) => linkHref(r.key)}
      columns={[
        { key: "n", label: E.person, render: (r) => r.name },
        { key: "t", label: E.status, render: (r) => r.text },
      ]}
      empty={E.nothing} />
  );
}

function LinkHelp() {
  const { t: tr } = useLocale();
  const ui = useUi();
  return (
    <div className={`${t.page} ${s.page}`}>
      <PageHead title={tr("swPeopleRest.esLinkTitle")}
        lede={tr("swPeopleRest.esLinkLede")}
        state={{ word: ui("st.link"), tone: "warning" }} />
    </div>
  );
}

function LinkPage(p: { k: string }) {
  const signer = useSigner(p.k);
  const { rows } = useEsign();
  const known = rows.some((r) => r.doc.signers.some((x) =>
    x.personId === p.k));
  if (!known) return <Outside />;
  return <ToSign signer={signer} title={E.toSignFor(signer.name)}
    lede={E.linkLede(signer.name)} />;
}

/**
 * Papers for one signer, on the page grid: those waiting for them
 * first, then those waiting for someone else, then the ones signed or
 * declined, each a one-line row on a white grouped list (PaperRow).
 * Used by the Me page and by a signing link.
 */
export function ToSign(p: { signer: Signer; title: string; lede: string }) {
  const { rows } = useEsign();
  const ui = useUi();
  const mine = rows.filter((r) => r.doc.signers.some((x) =>
    x.personId === p.signer.by));
  const waiting = waitingFor(mine, p.signer.by);
  const rest = mine.filter((r) => !waiting.includes(r));
  const others = rest.filter((r) =>
    r.progress.word === "Awaiting signature");
  const closed = rest.filter((r) => !others.includes(r));
  // A paper just signed moves from "waiting" to "finished": the rows
  // and headings slide to their new places instead of jumping. The
  // signed one is new in its list (its stamp lands there), so it does
  // not travel over the others.
  const page = useRef<HTMLDivElement>(null);
  useFlip(page, [rows]);
  const list = (id: string, title: string, flip: string,
    papers: EsignRow[], kind: PaperKind, key = (r: EsignRow) => r.doc.id) =>
    papers.length === 0 ? null : (
      <Card as="section" pad="md" labelledBy={id} container>
        <div data-flip={flip}>
          <SectionHeader level={2} id={id} title={title} />
        </div>
        <ul className={s.papers}>
          {papers.map((r) => (
            <PaperRow key={r.doc.id} row={r} as={p.signer} kind={kind}
              flip={key(r)} />))}
        </ul>
      </Card>);
  return (
    <div className={`${t.page} ${s.signPage}`} ref={page}>
      <PageHead title={p.title} lede={p.lede}
        state={waiting.length > 0
          ? { word: ui("st.toSign", { n: waiting.length }), tone: "warning" }
          : { word: ui("st.upToDate"), tone: "success" }} />
      {waiting.length === 0 ? (
        <Card as="section" pad="md" labelledBy="ts-wait" container>
          <div data-flip="h-wait">
            <SectionHeader level={2} id="ts-wait" title={E.waitingYou(0)} />
          </div>
          <Empty compact title={E.nothing} />
        </Card>
      ) : list("ts-wait", E.waitingYou(waiting.length), "h-wait", waiting,
        "mine")}
      {list("ts-others", E.others, "h-others", others, "others")}
      {list("ts-done", E.finished, "h-done", closed, "closed",
        (r) => `done:${r.doc.id}`)}
    </div>
  );
}

/** `#/me/sign`: the viewer's own papers to sign (E: Documents to sign). */
export function MySign() {
  const signer = useSigner();
  return <ToSign signer={signer} title={E.toSign} lede={E.toSignLede} />;
}
