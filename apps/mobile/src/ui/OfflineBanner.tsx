import { View } from "react-native";
import { useT } from "../i18n/LocaleContext";
import { radius, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Text } from "./Text";

/** "Showing saved data": shown whenever the data came from the cache. */
export function OfflineBanner(p: { visible: boolean }) {
  const t = useT();
  const { colors } = useTheme();
  if (!p.visible) return null;
  return (
    <View accessible accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ backgroundColor: colors.warningSoft,
        borderRadius: radius.control, padding: space.s3 }}>
      <Text variant="meta" tone="warning" bold>{t("common.offline")}</Text>
    </View>
  );
}
