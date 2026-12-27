import type { APIRoute } from "astro"
import { registrationExport } from "@/site/data/panel.data"
import { readFilter } from "@/site/lib/panel-filter"
import { exportFile } from "@/site/lib/server/export-file"

export const prerender = false

/** Only by POST: the filter has personal data, and each export is registered. */
export const POST: APIRoute = async ({ request, locals }) => {
    const { store, identity } = locals.panel
    const registrations = await store.export(
        readFilter(await request.formData()),
        identity.email
    )
    return exportFile(registrationExport, registrations)
}
