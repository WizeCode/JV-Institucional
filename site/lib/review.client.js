/**
 * Saves the Análise by itself: the status at once, the Observação when the typing
 * stops. Only what changed is sent. See registration-record.astro.
 * `onStatus(page)` hears of each status saved, with the page answered.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- used by workspace.client.js
function startReview(form, onStatus) {
    const TYPING_PAUSE = 800

    const root = form.closest("[data-record]")
    const note = form.elements.note
    const options = form.querySelectorAll("[type=radio]")
    const message = form.querySelector("[role=status]")
    const retryButton = form.querySelector("[data-retry]")
    const reopenButton = form.querySelector("[data-reopen]")
    const whatsapp = root.querySelector("[data-whatsapp]")
    const unapproval = root.querySelector("[data-unapproval]")

    // What was asked for. The one marked may still be waiting for the dialog.
    // In review, none is.
    let chosen = form.dataset.status
    const read = () => ({ status: chosen, note: note.value })

    // What the server has. A field is unknown from when it is sent until the answer
    // comes, and it stays so after a failure: it may have been saved all the same.
    let saved = read()
    let state = "saved"
    let hasFailed = false
    let timer
    let running
    let request

    const changes = () =>
        Object.entries(read()).filter(([name, value]) => value !== saved[name])

    function show(next) {
        state = next
        message.textContent = form.dataset[state]
        message.toggleAttribute("data-failed", state === "failed")
        retryButton.hidden = state !== "failed"
    }

    function send(entries, isLeaving = false) {
        request = new AbortController()
        return fetch(form.action, {
            method: "POST",
            body: new URLSearchParams(entries),
            // Goes on after the page is closed.
            keepalive: isLeaving,
            signal: request.signal,
        })
    }

    /** Puts in the page what depends on the Análise, as the server wrote it. */
    async function refresh(response) {
        if (!response.ok) throw new Error("not saved")
        const page = new DOMParser().parseFromString(
            await response.text(),
            "text/html"
        )
        for (const old of root.querySelectorAll("[data-refresh]")) {
            const fresh = page.querySelector(
                `[data-refresh=${old.dataset.refresh}]`
            )
            // Another page answered, like one that asks to sign in.
            if (!fresh) throw new Error("not saved")
            old.replaceWith(fresh)
        }
        return page
    }

    /** One at a time, so that the last change is the one that stays. */
    async function saveAll() {
        show("saving")
        try {
            for (let entries; (entries = changes()).length > 0;) {
                for (const [name] of entries) saved[name] = undefined
                const page = await refresh(await send(entries))
                Object.assign(saved, Object.fromEntries(entries))
                if (entries.some(([name]) => name === "status")) onStatus(page)
            }
            hasFailed = false
            show("saved")
        } catch {
            hasFailed = true
            show("failed")
        }
    }

    function save() {
        clearTimeout(timer)
        if (!running && changes().length > 0)
            running = saveAll().finally(() => {
                running = undefined
            })
        // What was typed was also erased.
        else if (!running && state !== "saved") show("saved")
        return running
    }

    if (!message.textContent.trim()) message.textContent = form.dataset.auto

    form.addEventListener("submit", (event) => {
        event.preventDefault()
        save()
    })
    note.addEventListener("input", () => {
        show("saving")
        clearTimeout(timer)
        timer = setTimeout(save, TYPING_PAUSE)
    })
    note.addEventListener("change", save)

    function choose(status) {
        for (const option of options) option.checked = option.value === status
        chosen = status
        reopenButton.hidden = status === "in_review"
        // Never the message of another status, not even before it is saved.
        if (whatsapp) whatsapp.href = whatsapp.dataset[status]
        save()
    }
    function changeStatus(status) {
        if (!unapproval || chosen !== "approved" || status === chosen)
            return choose(status)
        unapproval.returnValue = ""
        unapproval.showModal()
        unapproval.addEventListener(
            "close",
            () =>
                choose(unapproval.returnValue === "confirm" ? status : chosen),
            { once: true }
        )
    }
    for (const option of options)
        option.addEventListener("change", () => changeStatus(option.value))
    reopenButton.addEventListener("click", (event) => {
        event.preventDefault()
        // The button goes away, and the focus with it.
        message.focus()
        changeStatus("in_review")
    })
    retryButton.addEventListener("click", () => {
        message.focus()
        save()
    })

    return {
        save,
        isUnsaved: () => changes().length > 0,
        isFailing: () => state === "failed",
        /** Leaving now would lose what was written. */
        isAtRisk: () =>
            (hasFailed || !navigator.onLine) && changes().length > 0,
        /** Sends what is missing without waiting for the answer. */
        leave() {
            const entries = changes()
            if (entries.length === 0) return
            // What is on its way may be older: the last one must win.
            request?.abort()
            send(entries, true).catch(() => {})
        },
    }
}
