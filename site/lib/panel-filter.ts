import type { RegistrationFilter } from "@/lib/registration"
import { reviewSchema } from "@/lib/registration/schema"

export const SEARCH_MAX = 254

/**
 * The filter of the list, from the address or from a form. Anything that is not
 * a status shows them all.
 */
export function readFilter(sent: {
    get(name: string): unknown
}): RegistrationFilter {
    const typed = sent.get("q")
    return {
        status: reviewSchema.shape.status.safeParse(sent.get("status")).data,
        search:
            (typeof typed === "string" && typed.trim().slice(0, SEARCH_MAX)) ||
            undefined,
    }
}

/** The Cadastros selected in the list. None is not the same as all of them. */
export const readSelection = (form: FormData) => form.getAll("id").map(String)
