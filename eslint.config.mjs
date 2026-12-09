import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import tseslint from "typescript-eslint";

const AI_GUARDRAIL_RULES = {
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/no-non-null-assertion": "error",
  "@typescript-eslint/switch-exhaustiveness-check": "error",
  "@typescript-eslint/consistent-type-imports": [
    "error",
    { prefer: "type-imports", fixStyle: "inline-type-imports" },
  ],
  "@typescript-eslint/consistent-type-assertions": [
    "error",
    { assertionStyle: "as", objectLiteralTypeAssertions: "never" },
  ],
  "@typescript-eslint/no-unused-vars": [
    "error",
    { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
  ],
  "@typescript-eslint/restrict-template-expressions": [
    "error",
    { allowNumber: true, allowBoolean: true },
  ],
  "@typescript-eslint/no-confusing-void-expression": [
    "error",
    { ignoreArrowShorthand: true },
  ],
  "@typescript-eslint/no-shadow": "error",
  "@typescript-eslint/return-await": ["error", "in-try-catch"],
  complexity: ["error", 10],
  "max-depth": ["error", 3],
  "max-params": ["error", 5],
  "max-lines-per-function": [
    "error",
    { max: 90, skipBlankLines: true, skipComments: true },
  ],
  "max-lines": [
    "error",
    { max: 350, skipBlankLines: true, skipComments: true },
  ],
  eqeqeq: ["error", "always"],
  "no-else-return": "error",
  "no-nested-ternary": "error",
  "no-console": "error",
  "no-param-reassign": "error",
  "no-implicit-coercion": "error",
  "prefer-const": "error",
  "object-shorthand": "error",
  "no-restricted-syntax": [
    "error",
    {
      selector: "TSAsExpression > TSAsExpression",
      message:
        "Avoid double type assertions (as unknown as T). Validate or narrow the value instead.",
    },
  ],
};

const eslintConfig = defineConfig([
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "public/**",
    "next-env.d.ts",
    "vitest.config.mts",
    "next.config.ts",
    "eslint.config.mjs",
    "postcss.config.mjs",
  ]),
  js.configs.recommended,
  ...nextVitals,
  ...tseslint.configs.strictTypeChecked.map((config) => ({
    ...config,
    files: ["src/**/*.{ts,tsx}"],
  })),
  ...tseslint.configs.stylisticTypeChecked.map((config) => ({
    ...config,
    files: ["src/**/*.{ts,tsx}"],
  })),
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      ...AI_GUARDRAIL_RULES,
      "no-shadow": "off",
      "@next/next/no-img-element": "off",
    },
  },
  {
    files: ["src/lib/**/*.ts"],
    rules: {
      "@typescript-eslint/explicit-module-boundary-types": "error",
    },
  },
  {
    files: [
      "src/app/api/**/*.ts",
      "src/lib/**/*.ts",
      "src/i18n.ts",
      "src/proxy.ts",
      "src/app/**/error.tsx",
      "src/app/global-error.tsx",
    ],
    rules: {
      "no-console": ["error", { allow: ["info", "warn", "error"] }],
    },
  },
  {
    files: [
      "src/lib/templates/academic.ts",
      "src/lib/templates/classic.ts",
      "src/lib/templates/compact.ts",
      "src/lib/templates/creative.ts",
      "src/lib/templates/dark.ts",
      "src/lib/templates/executive.ts",
      "src/lib/templates/minimal.ts",
      "src/lib/templates/modern.ts",
      "src/lib/templates/professional.ts",
      "src/lib/templates/registry.ts",
      "src/lib/templates/schema.ts",
      "src/lib/templates/teal.ts",
      "src/lib/templates/warm.ts",
      "src/lib/sample-data.ts",
    ],
    rules: {
      "max-lines": "off",
      "max-lines-per-function": "off",
      "max-params": "off",
    },
  },
  {
    files: ["src/**/*.test.ts", "src/**/__tests__/**/*.ts"],
    rules: {
      complexity: "off",
      "max-depth": "off",
      "max-lines": "off",
      "max-lines-per-function": "off",
      "no-restricted-syntax": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/unbound-method": "off",
      "@typescript-eslint/explicit-module-boundary-types": "off",
    },
  },
]);

export default eslintConfig;
