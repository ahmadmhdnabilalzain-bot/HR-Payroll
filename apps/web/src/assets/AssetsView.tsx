import type { ViewProps } from "../kernel/ui";
import { AssetForm } from "./AssetForm";
import { AssetPage } from "./AssetPage";
import { AssetReport } from "./AssetReport";
import { Page } from "./Bits";
import { Categories } from "./Categories";
import { DisposeForm } from "./DisposeForm";
import { Register } from "./Register";
import { RunList, RunPage } from "./RunPage";
import { useAssets } from "./useAssets";
import s from "./assets.module.css";

/** `#/assets/...`: the one view of the module; it guards the seat. */
export function AssetsView(p: ViewProps) {
  const a = useAssets();
  const [x, y, z] = p.rest;
  if (!a.allowed) {
    return <Page title={a.say("na.title")}>
      <p className={s.muted}>{a.say("na.body")}</p></Page>;
  }
  if (x === "categories") return <Categories a={a} />;
  if (x === "report") return <AssetReport a={a} />;
  if (x === "run") {
    return y === undefined ? <RunList a={a} /> : <RunPage a={a} id={y} />;
  }
  if (x === "new") return <AssetForm a={a} id="" />;
  if (x === undefined || x === "register") return <Register a={a} />;
  if (y === "edit") return <AssetForm a={a} id={x} />;
  if (y === "dispose") return <DisposeForm a={a} id={x} />;
  return <AssetPage a={a} id={x} />;
}
