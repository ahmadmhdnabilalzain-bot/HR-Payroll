import { useEffect, useMemo, useRef, useState } from "react";
import { useDemo } from "../demo/state";
import { amountsHidden } from "../ui/mask";
import { viewerOf } from "./access";
import { shownKey } from "./docs-state";
import { DemoDocumentPort, type DocumentPort, type OpenRequest }
  from "./port";
import type { DocKind, OpenResult, Viewer } from "./types";

/** The port the viewer uses: the demo adapter, bound to the live store.
 * The real product swaps this one line for `ApiDocumentPort`. */
export function useDocPort(): DocumentPort {
  const { data, state } = useDemo();
  const latest = useRef({ d: data, s: state });
  latest.current = { d: data, s: state };
  return useMemo(() => new DemoDocumentPort(() => latest.current), []);
}

export interface OpenState {
  result: OpenResult | null;
  viewer: Viewer;
  shown: boolean;
  /** One more open of the same document (a copy for this person). */
  copy: (copyFor: string) => Promise<OpenResult>;
}

/**
 * Opens a document through the port and, once per visit, writes the
 * audit entry ("X opened passport of Y", or the refusal). A change of
 * what is shown (Show number, Hide amounts, a new version) opens again
 * without another entry.
 */
export function useOpenDoc(kind: DocKind, subject: string,
  focus: string | null): OpenState {
  const { data, state, dispatch } = useDemo();
  const port = useDocPort();
  const viewer = viewerOf(data, state);
  const id = `${kind}/${subject}`;
  const shown = state.docShown.includes(shownKey(viewer.id, id));
  const hide = amountsHidden(state);
  const [result, setResult] = useState<OpenResult | null>(null);
  const logged = useRef("");
  const req = (copyFor: string | null): OpenRequest => ({ kind, subject,
    viewer, focus, showNumber: shown, hideAmounts: hide, copyFor });
  const versions = state.docAdded.length + state.uploads.length;
  useEffect(() => {
    let live = true;
    void port.open(req(null)).then((r) => {
      if (!live) return;
      setResult(r);
      const visit = `${viewer.role}|${viewer.id}|${id}`;
      if (logged.current === visit || r.ok === false &&
        r.reason === "missing") return;
      logged.current = visit;
      dispatch({ type: "doc", op: { op: "open", open: { docId: id,
        by: viewer.id, role: viewer.role, on: data.expiry.asOf,
        refused: !r.ok, ...(viewer.readOnly ? { chairman: true } : {}) }
      } });
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [port, kind, subject, focus, shown, hide, viewer.role, viewer.id,
    versions]);
  return { result, viewer, shown, copy: (c) => port.open(req(c)) };
}
