import { NO_DOCUMENTS, setDocumentsPort, type DocumentsPort, type PortHost }
  from "../contracts/ports";
import { mayOpen, viewerOf } from "../docs/access";
import { allDocs, resolveDoc } from "../docs/catalogue";
import { docRefHref } from "../docs/href";
import type { DocRecord } from "../docs/types";
import type { Adapter } from "./adapter";

/**
 * Contracts <-> the Documents module. A contract keeps a document by its
 * id (`<kind>/<subject>`, the id the viewer opens); the file itself stays
 * with the Documents module, so nothing is copied or uploaded here. Only
 * company-level papers are offered (licences, policies, case files): a
 * paper that carries pay, or belongs to one person, is never listed, and
 * the viewer's own access rule decides what a seat may find.
 * Off: no picker, a file name written down.
 */
const offered = (h: PortHost): DocRecord[] => {
  const v = viewerOf(h.d, h.s);
  return allDocs({ d: h.d, s: h.s }).filter((x) => !x.hasPay &&
    x.holderId === null && (x.cls === "company" || x.cls === "policy" ||
      x.cls === "case") && mayOpen(v, x));
};

export const documentsPort: DocumentsPort = {
  id: "docs", present: true,
  search(h, text) {
    const t = text.trim().toLowerCase();
    return offered(h).filter((x) => t === "" ||
      x.title.toLowerCase().includes(t)).slice(0, 8)
      .map((x) => ({ id: x.id, label: x.title }));
  },
  label(h, id) {
    const i = id.indexOf("/");
    if (i < 0) return null;
    const x = resolveDoc({ d: h.d, s: h.s }, id.slice(0, i) as never,
      id.slice(i + 1));
    return x === null ? null : x.title;
  },
  href: (id) => id.includes("/") ? docRefHref(id) : null,
};

export const adapter: Adapter = {
  id: "contracts-docs",
  install() { setDocumentsPort(documentsPort); },
  uninstall() { setDocumentsPort(NO_DOCUMENTS); },
  effects: [],
};
