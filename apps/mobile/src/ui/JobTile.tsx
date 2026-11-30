import { View } from "react-native";
import type { JobId } from "../core/views";
import { useT } from "../i18n/LocaleContext";
import { jobKey } from "../i18n/keys";
import { MIN_TARGET, radius, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Badge } from "./Badge";
import { Glyph, JOB_GLYPH } from "./Glyph";
import { Pressy } from "./Pressy";
import { Text } from "./Text";

export const TILE_HEIGHT = MIN_TARGET * 2;

/** One everyday job: glyph, label and a count badge (never money). */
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
      style={{ flex: 1, minHeight: TILE_HEIGHT, backgroundColor:
        colors.surface, borderRadius: radius.panel, borderWidth: 1,
        borderColor: colors.hairline, padding: space.s3 }}>
      <View style={{ flex: 1, justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start",
          justifyContent: "space-between" }}>
          <Glyph name={JOB_GLYPH[p.job]} size={26} />
          {count === null ? null
            : <Badge text={count > 99 ? "99+" : String(count)}
              tone="ink" label={t("common.badge", { count })} />}
        </View>
        <Text variant="body" bold>{label}</Text>
      </View>
    </Pressy>
  );
}
