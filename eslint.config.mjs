import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "qxl-platform/**",
      "add on/**",
      "docs/seo/code-pack-2026-11-28/**",
      "public/health-tools/**",
      "**/*.js",
      "**/*.mjs",
      "node_modules/**"
    ],
  },
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react-hooks/set-state-in-effect": "off",
      "react/no-unescaped-entities": "off"
    }
  }
];

export default eslintConfig;
