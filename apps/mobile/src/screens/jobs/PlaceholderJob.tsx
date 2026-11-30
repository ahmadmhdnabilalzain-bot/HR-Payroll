import { useNav } from "../../app/AppContext";
import type { JobId } from "../../core/views";
import { jobKey } from "../../i18n/keys";
import { useT } from "../../i18n/LocaleContext";
import { EmptyState, Screen } from "../../ui";

/** Stands in for a job screen until its real one is built. */
export function PlaceholderJob(p: { job: JobId }) {
  const t = useT();
  const nav = useNav();
  return (
    <Screen title={t(jobKey(p.job))} onBack={nav.pop}>
      <EmptyState title={t(jobKey(p.job))}
        detail={t("job.placeholder")} />
    </Screen>
  );
}
