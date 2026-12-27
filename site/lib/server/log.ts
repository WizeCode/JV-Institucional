/** Codes only: never pass data of a Candidata, addresses or secrets. */
export function log(event: string, details: Record<string, string> = {}) {
    console.error(JSON.stringify({ event, ...details }))
}

/** The message of an error may hold what someone typed; its name does not. */
export const errorName = (error: unknown) =>
    error instanceof Error ? error.name : "unknown"
