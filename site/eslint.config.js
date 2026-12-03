import astro from "eslint-plugin-astro";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "artefacts", ".astro", "node_modules", "docs", "test-results"] },
  ...tseslint.configs.strict,
  ...astro.configs.recommended,
  {
    rules: {
      "no-console": ["error", { allow: ["info", "warn", "error"] }],
      eqeqeq: "error",
      // Cyclomatic complexity per function. Do not raise this to pass:
      // split the function, or list it as a named exception below.
      complexity: ["error", 12],
    },
  },
  { files: ["scripts/**", "tests/e2e/**"], rules: { "no-console": "off" } },
);
