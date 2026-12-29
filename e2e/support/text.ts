import { readFile } from "node:fs/promises"
import type { Locator } from "@playwright/test"
import { expected, type Difference } from "../contract/differences"
import { expect } from "./test"

/** One line per block of text, without the spacing of the markup. */
const normalize = (text: string) =>
    text
        .split("\n")
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .join("\n")

/**
 * Compares what the visitor reads, word for word, with the reference text. Only
 * the declared differences are accepted, and one that no longer matches the
 * reference fails. It waits for the text a script changes as the page opens.
 */
export async function expectReferenceText(
    element: Locator,
    reference: string,
    differences: Difference[] = []
) {
    const file = `e2e/snapshots/text/${reference}.txt`
    let text = normalize(await readFile(file, "utf8"))
    for (const difference of differences) {
        expect(text, `diferença sem uso em ${file}`).toContain(
            difference.before
        )
        text = text.replace(difference.before, () => expected(difference))
    }
    await expect
        .poll(async () => normalize(await element.innerText()))
        .toBe(normalize(text))
}
