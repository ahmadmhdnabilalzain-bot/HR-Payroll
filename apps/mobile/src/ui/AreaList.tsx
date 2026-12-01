import { View } from "react-native";
import type { HomeJob, JobId } from "../core/views";
import { useT } from "../i18n/LocaleContext";
import { jobKey } from "../i18n/keys";
import { MIN_TARGET, radius, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Badge } from "./Badge";
import { Icon, JOB_ICON } from "./Icon";
import { Pressy } from "./Pressy";
import { Text } from "./Text";

/** The jobs that are not everyday jobs: icon, label, count, chevron. */
export function AreaList(p: { jobs: readonly HomeJob[];
  onOpen: (job: JobId) => void }) {
  const t = useT();
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius:
      radius.panel, borderWidth: 1, borderColor: colors.hairline,
      overflow: "hidden" }}>
      {p.jobs.map((j, i) => {
        const label = t(jobKey(j.id));
        const count = j.badge !== null && j.badge > 0 ? j.badge : null;
        const spoken = count === null
          ? label : `${label}, ${t("common.badge", { count })}`;
        return (
          <Pressy key={j.id} label={spoken}
            onPress={() => p.onOpen(j.id)}
            style={{ minHeight: MIN_TARGET + space.s2 }}>
            <View style={{ flexDirection: "row", alignItems: "center",
              minHeight: MIN_TARGET + space.s2, gap: space.s3,
              paddingHorizontal: space.s4,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: colors.hairline }}>
              <Icon name={JOB_ICON[j.id]} size={22} color={colors.ink} />
              <View style={{ flex: 1 }}>
                <Text variant="body">{label}</Text>
              </View>
              {count === null ? null : (
                <Badge text={count > 99 ? "99+" : String(count)}
                  tone="neutral" label={t("common.badge", { count })} />
              )}
              <Icon name="chevron" size={16} color={colors.textFaint} />
            </View>
          </Pressy>
        );
      })}
    </View>
  );
}
