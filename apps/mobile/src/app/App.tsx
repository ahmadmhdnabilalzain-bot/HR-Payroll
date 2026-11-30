import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState }
  from "react";
import { ActivityIndicator, BackHandler, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createCache } from "../core/cache";
import type { Clock } from "../core/clock";
import { createMockApi } from "../core/mock/mock-api";
import { saveSettings, type Settings } from "../core/settings";
import { LocaleProvider, useT } from "../i18n/LocaleContext";
import { biometricPort } from "../platform/biometric";
import { subscribeLinks } from "../platform/linking";
import { pushPort } from "../platform/push";
import { createAppStore } from "../platform/storage";
import { useBrandFont } from "../theme/fonts";
import { useTheme } from "../theme/useTheme";
import { Text } from "../ui";
import { AppContext, type AppValue } from "./AppContext";
import { LockedScreen } from "./Gate";
import { routeForLink } from "./linkRoute";
import { currentRoute, initialNav, navReducer, type Route } from "./nav";
import { ScreenRouter } from "./ScreenRouter";
import { useBoot } from "./useBoot";

function Warning(p: { show: boolean }) {
  const t = useT();
  const { colors } = useTheme();
  if (!p.show) return null;
  return (
    <View accessibilityRole="alert" style={{ padding: 12,
      backgroundColor: colors.warningSoft }}>
      <Text variant="meta" tone="warning" bold>{t("storage.warning")}</Text>
    </View>
  );
}

/** The whole app: services, settings, gate, navigation, links. */
export function App({ clock }: { clock: Clock }) {
  useBrandFont();
  const [storeDown, setStoreDown] = useState(false);
  const [store] = useState(() => createAppStore(() => setStoreDown(true)));
  const api = useMemo(() => createMockApi({ clock }), [clock]);
  const cache = useMemo(() => createCache(store, clock), [store, clock]);
  const boot = useBoot(store, biometricPort);
  const [nav, dispatch] = useReducer(navReducer, initialNav);
  const [personId, setPersonId] = useState<string | null>(null);
  const pending = useRef<Route | null>(null);
  const live = useRef({ personId });
  live.current = { personId };

  const open = useCallback((url: string | null) => {
    const route = url === null ? null : routeForLink(url);
    if (route === null) {
      if (url !== null) console.warn("link opens nothing", url);
      return;
    }
    if (live.current.personId === null) pending.current = route;
    else dispatch({ type: "push", route });
  }, []);
  useEffect(() => subscribeLinks(open), [open]);
  useEffect(() => pushPort.onTap(open), [open]);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (nav.stack.length <= 1) return false;
      dispatch({ type: "pop" });
      return true;
    });
    return () => sub.remove();
  }, [nav.stack.length]);

  const { settings, setSettings } = boot;
  const updateSettings = useCallback((patch: Partial<Settings>) => {
    if (settings === null) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(store, next).catch((e: unknown) => {
      console.warn("settings could not be saved", e);
      setStoreDown(true);
    });
  }, [settings, setSettings, store]);

  if (settings === null) return <Splash />;
  const value: AppValue = {
    api, clock, cache, push: pushPort, biometric: biometricPort,
    settings, updateSettings, personId, locale: settings.locale,
    signIn: (id) => {
      setPersonId(id);
      dispatch({ type: "replaceRoot", route: { name: "home" } });
      const p = pending.current;
      pending.current = null;
      if (p !== null) dispatch({ type: "push", route: p });
    },
    signOut: () => {
      setPersonId(null);
      dispatch({ type: "replaceRoot", route: { name: "signin" } });
    },
    nav: {
      route: currentRoute(nav), canGoBack: nav.stack.length > 1,
      push: (route) => dispatch({ type: "push", route }),
      pop: () => dispatch({ type: "pop" }),
      replaceRoot: (route) => dispatch({ type: "replaceRoot", route }),
    },
  };
  return (
    <SafeAreaProvider>
      <LocaleProvider locale={settings.locale}>
        <StatusBar style="auto" />
        <Warning show={storeDown || boot.invalid.length > 0} />
        {boot.gate === "open" ? (
          <AppContext.Provider value={value}>
            <ScreenRouter />
          </AppContext.Provider>
        ) : (
          <LockedScreen checking={boot.gate === "checking"}
            onUnlock={boot.retryGate} />
        )}
      </LocaleProvider>
    </SafeAreaProvider>
  );
}

function Splash() {
  return (
    <View style={{ flex: 1, justifyContent: "center" }}>
      <ActivityIndicator accessibilityLabel="Loading" />
    </View>
  );
}
