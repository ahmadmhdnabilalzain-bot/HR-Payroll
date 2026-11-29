import type { AskVerdict } from "../demo/asks-state";
import type { ItDraft, ItStatus } from "../demo/it-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useToast } from "../ui/Toast";
import {
  escalateTarget,
  nextDevice,
  remindTarget,
  STATUS_TEXT,
  type ItRow,
} from "./model";
import { codePrefix } from "../tenant/workforce";

/**
 * Every step a person takes on an IT request, as one call each, with
 * its toast and its undo. A step is one entry in the IT log (and, where
 * it ends the request, one sign-off in the request catalogue), so the
 * audit trail, the history and the notes all follow without more code.
 * Nothing is ordered or charged until the sign-off steps are done: the
 * screens offer the ordering steps only at IT's step.
 */
export function useItActions() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const on = data.signing.asOf;
  const person = data.people.person(me);

  const log = (event: ItDraft, msg: string, extra = 0): void => {
    const seq = state.nextIt;
    dispatch({ type: "it-log", event });
    toast.show(msg, () => {
      for (let i = 0; i <= extra; i++) {
        dispatch({ type: "it-unlog", seq: seq + i });
      }
    });
  };

  const mark = (r: ItRow, verdict: AskVerdict, order: number,
    comment: string | null): void => dispatch({ type: "ask-mark",
    mark: { askId: r.id, order, verdict, by: me,
      name: person?.name.en ?? me, title: person?.role.en ?? "",
      role: state.role, on, comment } });

  const undoMark = (r: ItRow, msg: string): void =>
    toast.show(msg, () => dispatch({ type: "ask-unmark", askId: r.id }));

  const base = { by: me, on };

  return {
    me,
    note: (r: ItRow, text: string): void => log({ kind: "note", text,
      askId: r.id, ...base }, "Note added."),
    remind: (r: ItRow): void => {
      const to = remindTarget(data, r);
      log({ kind: "remind", toId: to, auto: false, askId: r.id, ...base },
        `Reminder sent to ${data.people.person(to)?.name.en ?? "them"}.`);
    },
    escalate: (r: ItRow): void => {
      const to = escalateTarget(data, r);
      log({ kind: "escalate", toId: to, askId: r.id, ...base },
        `Escalated to ${data.people.person(to)?.name.en ?? "them"}.`);
    },
    setTech: (r: ItRow, techId: string): void => log({ kind: "tech",
      techId, askId: r.id, ...base }, "Technician set."),
    setStatus: (r: ItRow, status: ItStatus, opts: { expected?: string;
      reason?: string } = {}): void => log({ kind: "status", status,
      expected: opts.expected ?? null, reason: opts.reason ?? null,
      askId: r.id, ...base }, STATUS_TEXT[status] + "."),
    giveDevice: (r: ItRow, tag: string, serial: string): void => {
      if (r.model === undefined) return;
      log({ kind: "device", tag, serial, modelId: r.model.id,
        auto: false, askId: r.id, ...base },
      `${tag} given to ${data.people.person(r.employeeId)?.name.en ??
        "them"}.`);
    },
    /** Delivered: the device and its asset record are made for them
     * when none was given, a replaced device is taken back, then the
     * IT step is signed off. */
    deliver: (r: ItRow): void => {
      let extra = 0;
      const seq = state.nextIt;
      if (r.model !== undefined && r.device === null) {
        const d = nextDevice(data, state, r.model.id);
        dispatch({ type: "it-log", event: { kind: "device", tag: d.tag,
          serial: d.serial, modelId: r.model.id, auto: true,
          askId: r.id, ...base } });
        extra++;
      }
      const held = r.choices.held;
      if (r.type === "it-replace" &&
        held?.startsWith(`${codePrefix()}-`) === true) {
        dispatch({ type: "it-log", event: { kind: "return",
          tag: held.split(" ")[0]!, askId: r.id, ...base } });
        extra++;
      }
      dispatch({ type: "it-log", event: { kind: "status",
        status: "delivered", expected: null, reason: null, askId: r.id,
        ...base } });
      mark(r, "signed", r.progress.current?.order ?? r.chain.length, null);
      toast.show("Delivered. The asset record is made.", () => {
        for (let i = 0; i <= extra; i++) {
          dispatch({ type: "it-unlog", seq: seq + i });
        }
        dispatch({ type: "ask-unmark", askId: r.id });
      });
    },
    decline: (r: ItRow, reason: string): void => {
      const seq = state.nextIt;
      dispatch({ type: "it-log", event: { kind: "status",
        status: "declined", expected: null, reason, askId: r.id,
        ...base } });
      mark(r, "declined", r.progress.current?.order ?? r.chain.length,
        reason);
      toast.show("Declined with your reason.", () => {
        dispatch({ type: "it-unlog", seq });
        dispatch({ type: "ask-unmark", askId: r.id });
      });
    },
    sign: (r: ItRow, verdict: AskVerdict, comment: string | null): void => {
      mark(r, verdict, r.progress.current?.order ?? 0, comment);
      undoMark(r, verdict === "signed" ? "Signed off." : verdict ===
        "returned" ? "Returned with your comment." : "Declined.");
    },
    withdraw: (r: ItRow): void => {
      mark(r, "withdrawn", 0, null);
      undoMark(r, "Withdrawn.");
    },
    resend: (r: ItRow): void => {
      mark(r, "resent", 0, null);
      undoMark(r, "Sent again.");
    },
    returnAsset: (tag: string, askId = ""): void => log({ kind: "return",
      tag, askId, ...base }, `${tag} marked as returned.`),
    restock: (modelId: string, qty: number): void => log({
      kind: "restock", modelId, qty, askId: "", ...base },
    `${qty} received into stock.`),
  };
}
