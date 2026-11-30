// Metro setup for a pnpm workspace. The shared packages expose
// TypeScript source through package.json "exports", so package exports
// must be on and Metro must watch the packages folder.
const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.join(workspaceRoot, "packages"),
];

config.resolver.nodeModulesPaths = [
  path.join(projectRoot, "node_modules"),
  path.join(workspaceRoot, "node_modules"),
];

config.resolver.unstable_enablePackageExports = true;

module.exports = config;
