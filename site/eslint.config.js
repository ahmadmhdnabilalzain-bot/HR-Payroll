import astro from "eslint-plugin-astro";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "artefacts", ".astro", "node_modules", "docs", "test-results"] },
  ...tseslint.configs.strict,
  ...astro.configs.recommended,
  {
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: "error",
    },
  },
  { files: ["scripts/**", "tests/e2e/**"], rules: { "no-console": "off" } },
);
