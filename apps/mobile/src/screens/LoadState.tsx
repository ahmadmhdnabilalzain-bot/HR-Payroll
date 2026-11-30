import { ActivityIndicator } from "react-native";
import type { Loaded } from "../app/useCached";
import { useT } from "../i18n/LocaleContext";
import { Button, EmptyState } from "../ui";

/** Shared loading and error views for a Loaded<T>; null when ready. */
export function LoadState<T>(p: { state: Loaded<T> }) {
  const t = useT();
  const s = p.state;
  if (s.status === "loading") {
    return <ActivityIndicator accessibilityLabel={t("common.loading")} />;
  }
  if (s.status === "error") {
    return (
      <EmptyState title={t("common.error")} detail={s.error.message}
        action={<Button label={t("common.retry")} onPress={s.reload}
          variant="secondary" />} />
    );
  }
  return null;
}
