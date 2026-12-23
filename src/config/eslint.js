// @ts-check
// Shared ESLint flat-config presets. Import rules encode the role boundaries
// from ADR-0009: each app may import only its own role's API entry point.
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tseslint from "typescript-eslint";

const ignores = { ignores: [".next/**", "dist/**", "coverage/**", "next-env.d.ts"] };

/** @type {Record<"customer" | "admin" | "public", string[]>} */
const forbiddenByRole = {
  customer: ["@patchpilot/api/admin", "@patchpilot/api/admin/*"],
  admin: ["@patchpilot/api/customer", "@patchpilot/api/customer/*"],
  public: ["@patchpilot/api", "@patchpilot/api/*"],
};

/**
 * Preset for a Next.js app.
 * @param {{ role: "customer" | "admin" | "public" }} options
 */
export function nextApp({ role }) {
  return [
    ignores,
    ...nextVitals,
    ...nextTs,
    {
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                group: forbiddenByRole[role],
                message: `The ${role} app must not import another role's API code (ADR-0009).`,
              },
            ],
          },
        ],
      },
    },
  ];
}

/** Preset for a TypeScript library package. */
export function library() {
  return [ignores, ...tseslint.configs.recommended];
}
