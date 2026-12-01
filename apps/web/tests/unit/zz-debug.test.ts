import { it } from "vitest";
import { mayOpen, roleAllows } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import { ALL_AREAS } from "../../src/nav/areas";
import { mirrorFeatures, FEATURE_OFF, featureOn } from "../../src/feature-switch/mirror";
import { ssoSwitchOn, ssoPageOpen } from "../../src/sso/gate";
it("dbg", () => {
  mirrorFeatures({ ...FEATURE_OFF, sso: true } as never);
  const st = { role: "hr", seatGrants: [], readOnly: false } as never;
  const a = ALL_AREAS.find((x) => x.id === "setup.sso")!;
  throw new Error(JSON.stringify({ sw: ssoSwitchOn(), fo: featureOn("sso" as never),
    mo: mayOpen(seatOf(st), { section: "setup", rest: ["access", "sso"] }),
    ra: roleAllows(a, seatOf(st)), seat: seatOf(st), status: a.status, roles: a.roles }));
});
