import actions from "./actions.client.js?raw"
import review from "./review.client.js?raw"
import workspace from "./workspace.client.js?raw"

/**
 * The only script of the Painel, written whole at the end of each page.
 * `panel-guard.ts` lets the browser run this exact text and nothing else.
 */
export const PANEL_SCRIPT = [actions, review, workspace].join("\n")
