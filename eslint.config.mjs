import { defineConfig, globalIgnores } from "eslint/config"
import astro from "eslint-plugin-astro"
import tseslint from "typescript-eslint"

const VENDOR_MESSAGE =
    "SDK de fornecedor não entra na UI: use a interface do app em lib/. Ver docs/CONVENTIONS.md §10."

const eslintConfig = defineConfig([
    tseslint.configs.recommended,
    astro.configs["flat/recommended"],
    {
        rules: {
            "@typescript-eslint/no-unused-vars": [
                "warn",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_",
                },
            ],
        },
    },
    {
        // Everything that renders.
        files: [
            "components/**/*.{ts,tsx}",
            "site/{components,layouts,pages,data}/**/*.{ts,tsx,astro}",
        ],
        rules: {
            "no-restricted-imports": [
                "error",
                {
                    patterns: [
                        {
                            group: [
                                "cloudflare:*",
                                "@cloudflare/*",
                                "**/lib/*/adapters/*",
                            ],
                            message: VENDOR_MESSAGE,
                        },
                    ],
                },
            ],
        },
    },
    globalIgnores([
        "playwright-report/**",
        "test-results/**",
        ".astro/**",
        ".cloudflare/**",
        "dist/**",
    ]),
])

export default eslintConfig
