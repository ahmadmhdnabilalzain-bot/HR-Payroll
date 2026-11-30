import {
  conversationsFor, esignDocs, esignProgress, homeNoticesForEmployee,
  homeTasksForEmployee, messagesFor, myDocumentViews,
} from "@payroll/demo-data";
import type {
  AnnouncementView, MessageView, PaperView, SignDocView, TaskView,
} from "../views";
import { biOf, labelBi, nameBi } from "./bi";
import type { MockCtx } from "./ctx";
import { roleOf } from "./people";

export function announcementsOf(ctx: MockCtx, id: string)
  : AnnouncementView[] {
  roleOf(ctx, id);
  return homeNoticesForEmployee(ctx.c, id).map((n) => ({ id: n.id,
    title: biOf(n.title), body: biOf(n.body), postedOn: n.postedOn.iso,
    pinned: n.pinned }));
}

/** Direct, group and team chats; the announcements channel is apart. */
export function messagesOf(ctx: MockCtx, id: string): MessageView[] {
  roleOf(ctx, id);
  const chats = conversationsFor(ctx.c, id)
    .filter((x) => x.kind !== "announcements");
  return chats.flatMap((x) => messagesFor(ctx.c, x.id, id))
    .map((m) => ({ id: m.id, from: nameBi(ctx.c, m.fromId),
      text: biOf(m.text), at: m.at }))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

export function tasksOf(ctx: MockCtx, id: string): TaskView[] {
  roleOf(ctx, id);
  return homeTasksForEmployee(ctx.c, id).filter((t) => t.status === "open")
    .map((t) => ({ id: t.id, title: biOf(t.title),
      detail: biOf(t.detail), dueOn: t.dueOn?.iso ?? null,
      overdue: t.urgency === "overdue", webPath: `tasks/${t.id}` }));
}

/** Papers the person is a signer of, and whether their line is signed. */
export function signDocsOf(ctx: MockCtx, id: string): SignDocView[] {
  roleOf(ctx, id);
  return esignDocs(ctx.c)
    .filter((d) => d.signers.some((s) => s.personId === id))
    .map((d) => {
      const mine = esignProgress(d).lines.find((l) =>
        l.signer.personId === id);
      return { id: d.id, title: biOf(d.title),
        signed: mine?.mark?.verdict === "signed" };
    });
}

const PAPER_STATE = { expired: "expired", "expiring-30": "expiring",
  "expiring-90": "expiring", valid: "valid" } as const;

export function papersOf(ctx: MockCtx, id: string): PaperView[] {
  roleOf(ctx, id);
  const state = new Map(ctx.c.documents.map((d) => [d.id, d.state]));
  return myDocumentViews(ctx.c, id).map((d) => ({ id: d.id,
    kind: labelBi(`doc.${d.kind}`), number: d.number,
    expiresOn: d.expiresOn.iso, daysLeft: d.daysLeft,
    state: PAPER_STATE[state.get(d.id) ?? "valid"] }));
}
