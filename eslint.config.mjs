import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["frontend/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/backend/**",
                "@/generated/**",
                "@prisma/*",
                "pg",
                "node:*",
                "server-only",
              ],
              message:
                "El frontend consume contratos compartidos y servicios HTTP; el acceso a datos pertenece al backend.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["backend/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/frontend/**", "react", "react-dom", "react-dom/*"],
              message:
                "El backend no depende de componentes ni del estado del frontend.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "generated/**",
  ]),
]);

export default eslintConfig;
