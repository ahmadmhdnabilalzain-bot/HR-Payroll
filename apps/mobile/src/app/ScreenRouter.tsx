import { SettingsScreen } from "../screens/SettingsScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { SignInScreen } from "../screens/SignInScreen";
import { JOB_SCREENS, PayslipDetailScreen } from "../screens/jobs";
import { useNav } from "./AppContext";

/** Maps the route on top of the stack to its screen. */
export function ScreenRouter() {
  const { route } = useNav();
  switch (route.name) {
    case "signin": return <SignInScreen />;
    case "home": return <HomeScreen />;
    case "settings": return <SettingsScreen />;
    case "payslip": return <PayslipDetailScreen />;
    case "job": {
      const Job = JOB_SCREENS[route.job];
      return <Job />;
    }
  }
}
