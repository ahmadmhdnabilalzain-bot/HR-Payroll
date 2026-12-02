import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { feedOf } from "../docs/catalogue";
import { docHref } from "../docs/href";
import { isDocKind } from "../docs/kinds";
import { OpenDocument } from "../docs/OpenDocument";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { FilterList } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { inboxTasks } from "../home/inbox/model";
import { StatusChip } from "../ui/kit";
import m from "./mine.module.css";

/** Fewer days than this reads "Check" (HR's own renewal window). */
const CHECK_DAYS = 30;

/**
 * E05: the viewer's documents with plain dates. When HR asked for new
 * papers (a document task), the one action marks them sent, the same
 * task Home lists, with an undo.
 */
export function MyDocuments() {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  // The one expiry feed (as the profile reads it): every paper the
  // person holds, not only the few the pay-run checks carry.
  const rows = feedOf(data).filter((r) => r.employeeId === me
    && r.kind !== "regulated-role").map((r) => ({ id: r.id, kind: r.kind,
    kindText: r.display.kind, number: r.numberMasked,
    expiresOn: { display: r.display.expires }, daysLeft: r.daysLeft }));
  const task = inboxTasks(data, state).find((x) =>
    x.source.kind === "document");
  const action = task === undefined ? undefined : task.done ? (
    <span className={m.status} role="status">
      <StatusChip tone="positive">{t("me.sentDone")}</StatusChip>
    </span>
  ) : (
    <button type="button" className={`${b.btn} ${b.primary}`}
      onClick={() => {
        dispatch({ type: "task-done", id: task.id });
        toast.show(t("me.sentToast"), () =>
          dispatch({ type: "task-undone", id: task.id }));
      }}>
      {t("me.sentPapers")}
    </button>
  );
  return (
    <FilterList title={t("me.documentsTitle")}
      lede={task === undefined ? t("me.documentsLede")
        : `${task.title}. ${task.dueText}.`}
      actions={action} rows={rows} rowKey={(x) => x.id}
      rowHref={(x) => isDocKind(x.kind)
        ? docHref(x.kind, x.id) : hrefOf("me", "profile")}
      columns={[
        { key: "d", label: t("me.colDocument"), render: (x) => {
          const name = x.kindText.charAt(0).toUpperCase() +
            x.kindText.slice(1);
          return isDocKind(x.kind) ? <OpenDocument kind={x.kind}
            subject={x.id}>{name}</OpenDocument> : name;
        } },
        { key: "n", label: t("me.colNumber"), render: (x) => x.number },
        { key: "e", label: t("me.colExpires"), render: (x) =>
          `${x.expiresOn.display}, ${t("me.daysLeft", {
            count: x.daysLeft })}` },
        { key: "s", label: t("me.colStatus"), end: true, render: (x) => (
          <StatusChip tone={x.daysLeft <= CHECK_DAYS ? "attention"
            : "positive"}>
            {x.daysLeft <= CHECK_DAYS ? t("me.docCheck") : t("me.docValid")}
          </StatusChip>) }]}
      rowActions={(x) => isDocKind(x.kind) ? <OpenDocument kind={x.kind}
        subject={x.id} variant="button">
          {t("swProMeDocs.meOpen")}</OpenDocument> : null}
      empty={t("me.documentsEmpty")} />
  );
}
