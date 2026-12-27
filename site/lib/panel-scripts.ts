import print from "./print.client.js?raw"
import review from "./review.client.js?raw"

/**
 * The only scripts of the Painel, each written whole in the page. `panel-guard.ts`
 * lets the browser run these exact texts and nothing else.
 */
export const PANEL_SCRIPTS = { print, review }
