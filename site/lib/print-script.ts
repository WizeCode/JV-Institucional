/**
 * The only script of the Painel: a button cannot open the print dialog without
 * one. `panel-guard.ts` lets the browser run this exact text and nothing else.
 */
export const PRINT_SCRIPT = `for (const button of document.querySelectorAll("[data-print]")) {
    button.hidden = false
    button.addEventListener("click", () => window.print())
}`
