import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useT } from "../i18n/LocaleContext";
import { GUTTER, MIN_TARGET, space } from "../theme/tokens";
import { useTheme } from "../theme/useTheme";
import { Icon } from "./Icon";
import { Pressy } from "./Pressy";
import { Text } from "./Text";

export interface ScreenProps {
  title: string;
  /** Shows the back button when given. */
  onBack?: () => void;
  /** Content at the far end of the header (e.g. a settings button). */
  headerEnd?: ReactNode;
  /** False for screens that scroll their own list. */
  scroll?: boolean;
  /** Content below the scroll area, inside the safe area (a tab bar). */
  bottom?: ReactNode;
  children: ReactNode;
}

/** Safe area, header (back and title) and a gutter of 16. */
export function Screen(p: ScreenProps) {
  const t = useT();
  const { colors } = useTheme();
  const inner = { padding: GUTTER, gap: space.s4, flexGrow: 1 };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flexDirection: "row", alignItems: "center",
        minHeight: MIN_TARGET + space.s2, paddingHorizontal: GUTTER,
        gap: space.s2 }}>
        {p.onBack === undefined ? null : (
          <Pressy label={t("common.back")} onPress={p.onBack}
            style={{ justifyContent: "center", alignItems: "center" }}>
            <View style={{ transform: [{ scaleX: -1 }] }}>
              <Icon name="chevron" size={20} />
            </View>
          </Pressy>
        )}
        <View style={{ flex: 1 }}>
          <Text variant="title" accessibilityRole="header">{p.title}</Text>
        </View>
        {p.headerEnd}
      </View>
      {p.scroll === false ? (
        <View style={[inner, { flex: 1 }]}>{p.children}</View>
      ) : (
        <ScrollView contentContainerStyle={inner}>{p.children}</ScrollView>
      )}
      {p.bottom}
    </SafeAreaView>
  );
}
