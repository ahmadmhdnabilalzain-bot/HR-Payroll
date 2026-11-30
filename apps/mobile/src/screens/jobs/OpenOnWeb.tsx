import { Linking } from "react-native";
import { webUrlFor } from "../../core/links";
import { useT } from "../../i18n/LocaleContext";
import { Button } from "../../ui";

/** "Open on the web" for an item page such as "tasks/t-1". */
export function OpenOnWeb(p: { path: string }) {
  const t = useT();
  return (
    <Button label={t("common.openOnWeb")} variant="secondary"
      onPress={() => { void Linking.openURL(webUrlFor(p.path)); }} />
  );
}
