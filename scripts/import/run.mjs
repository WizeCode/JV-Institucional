// Brings the old Cadastros, from the CSV of the WordPress site, to the Painel.
// See docs/IMPORTACAO.md.
//
//   npm run import:cadastros -- arquivo.csv --conferir | --homologacao | --producao
//
// Node runs TypeScript by itself, but knows nothing of the `@/` of this project
// nor of imports without an extension. This teaches it both, before the rest.
import { registerHooks } from "node:module"

const root = new URL("../../", import.meta.url)

registerHooks({
    resolve(specifier, context, next) {
        const target = specifier.startsWith("@/")
            ? new URL(specifier.slice(2), root).href
            : specifier
        const isOurs =
            /^(\.|file:)/.test(target) && !/\.(ts|mjs|js|json)$/.test(target)
        return next(isOurs ? `${target}.ts` : target, context)
    },
})

const { main } = await import("./main.ts")
process.exitCode = await main(process.argv.slice(2))
