import { registerRootComponent } from "expo";
import { App } from "./src/app/App";
import { systemClock } from "./src/platform/system-clock";

function Root() {
  return <App clock={systemClock} />;
}

registerRootComponent(Root);
