import { View } from "react-native";
import type { JobId } from "../core/views";
import { useT } from "../i18n/LocaleContext";
import { jobKey } from "../i18n/keys";
import { MIN_TARGET, radius, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Badge } from "./Badge";
import { Icon, JOB_ICON } from "./Icon";
import { Pressy } from "./Pressy";
import { Text } from "./Text";

export const TILE_HEIGHT = MIN_TARGET * 2;

/** One everyday job: its icon, label and a count badge (never money). */
export function JobTile(p: { job: JobId; badge: number | null;
  onPress: () => void }) {
  const t = useT();
  const { colors } = useTheme();
  const label = t(jobKey(p.job));
  const count = p.badge !== null && p.badge > 0 ? p.badge : null;
  const spoken = count === null
    ? label : `${label}, ${t("common.badge", { count })}`;
  return (
    <Pressy label={spoken} onPress={p.onPress}
      style={{ flex: 1, minHeight: TILE_HEIGHT,
        backgroundColor: colors.surface2, borderRadius: radius.panel,
        padding: space.s3 }}>
      <View style={{ flex: 1, justifyContent: "space-between",
        gap: space.s2 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start",
          justifyContent: "space-between" }}>
          <Icon name={JOB_ICON[p.job]} size={26} color={colors.ink} />
          {count === null ? null
            : <Badge text={count > 99 ? "99+" : String(count)}
              tone="ink" label={t("common.badge", { count })} />}
        </View>
        <Text variant="meta" bold>{label}</Text>
      </View>
    </Pressy>
  );
}
