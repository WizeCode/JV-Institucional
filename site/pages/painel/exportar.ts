import type { APIRoute } from "astro"
import { registrationExport } from "@/site/data/panel.data"
import { readSelection } from "@/site/lib/panel-filter"
import { exportFile } from "@/site/lib/server/export-file"

export const prerender = false

/** Only by POST: personal data leaves the Painel, and each export is registered. */
export const POST: APIRoute = async ({ request, locals, redirect }) => {
    const { store, identity } = locals.panel
    const ids = readSelection(await request.formData())
    if (ids.length === 0) return redirect("/painel", 303)
    const registrations = await store.export({ ids }, identity.email)
    return exportFile(registrationExport, registrations)
}
