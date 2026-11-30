export async function allModules() {
  return (await import("../../src/talentx/payprop/module")).default;
}
