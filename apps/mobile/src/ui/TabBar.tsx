import { View } from "react-native";
import { useT } from "../i18n/LocaleContext";
import { MIN_TARGET, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Icon, type IconName } from "./Icon";
import { Pressy } from "./Pressy";
import { Text } from "./Text";

export type TabId = "home" | "today" | "leave" | "payslips" | "settings";

/** The five tabs, in order, with their icon and label key. */
export const TABS: readonly {
  id: TabId; icon: IconName; label: "tabs.home" | "home.tile.today"
    | "home.tile.leave" | "home.tile.payslips" | "home.settings";
}[] = [
  { id: "home", icon: "home", label: "tabs.home" },
  { id: "today", icon: "clock", label: "home.tile.today" },
  { id: "leave", icon: "calendar", label: "home.tile.leave" },
  { id: "payslips", icon: "wallet", label: "home.tile.payslips" },
  { id: "settings", icon: "sliders", label: "home.settings" },
];

/** The bottom bar: five tabs, icon and label, the active one in ink. */
export function TabBar(p: { active: TabId; onPress: (tab: TabId) => void }) {
  const t = useT();
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={t("tabs.bar")}
      style={{ flexDirection: "row", backgroundColor: colors.surface,
        borderTopWidth: 1, borderTopColor: colors.hairline,
        paddingTop: space.s1 }}>
      {TABS.map((tab) => {
        const on = tab.id === p.active;
        const iconColor = on ? colors.ink : colors.textMuted;
        return (
          <Pressy key={tab.id} role="tab" selected={on}
            label={t(tab.label)} onPress={() => p.onPress(tab.id)}
            style={{ flex: 1, minHeight: MIN_TARGET + space.s2,
              alignItems: "center", justifyContent: "center" }}>
            <View style={{ alignItems: "center", gap: space.s1 }}>
              <Icon name={tab.icon} size={24} color={iconColor} />
              <Text variant="caption" bold={on} align="center"
                tone={on ? "text" : "muted"}>
                {t(tab.label)}
              </Text>
            </View>
          </Pressy>
        );
      })}
    </View>
  );
}
