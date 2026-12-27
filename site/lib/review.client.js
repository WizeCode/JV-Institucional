// Saves the Análise by itself: the status at once, the Observação when the typing
// stops. Only what changed is sent. See registration-record.astro.
;(() => {
    const TYPING_PAUSE = 800

    const form = document.querySelector("[data-review]")
    const note = form.elements.note
    const message = form.querySelector("[role=status]")
    const retryButton = form.querySelector("[data-retry]")
    const undoButton = form.querySelector("[data-undo-status]")
    const unapproval = document.querySelector("[data-unapproval]")

    const read = () => ({
        status: form.elements.status.value,
        note: note.value,
    })
    const labelOf = (status) =>
        form
            .querySelector(`[name=status][value=${status}]`)
            .parentElement.textContent.trim()

    let saved = read()
    // Before the last change of status, to go back to it.
    let previousStatus
    let timer
    let running
    let request
    let hasFailed = false
    let isWaiting = false

    function changes() {
        const now = read()
        // An answer still to be given in the dialog is not a change yet.
        if (unapproval?.open) now.status = saved.status
        return Object.entries(now).filter(
            ([name, value]) => value !== saved[name]
        )
    }

    function show(state) {
        hasFailed = state === "failed"
        isWaiting = state !== "saved"
        message.textContent = form.dataset[state]
        message.toggleAttribute("data-failed", hasFailed)
        retryButton.hidden = !hasFailed
        undoButton.hidden = state !== "saved" || !previousStatus
        if (previousStatus)
            undoButton.textContent = `${form.dataset.undo} ${labelOf(previousStatus)}`
    }

    async function send(entries, isLeaving = false) {
        request = new AbortController()
        const response = await fetch(location.pathname, {
            method: "POST",
            body: new URLSearchParams(entries),
            // Goes on after the page is closed.
            keepalive: isLeaving,
            signal: request.signal,
        })
        if (!response.ok) throw new Error("not saved")
        const page = new DOMParser().parseFromString(
            await response.text(),
            "text/html"
        )
        for (const old of document.querySelectorAll("[data-refresh]")) {
            const fresh = page.querySelector(
                `[data-refresh=${old.dataset.refresh}]`
            )
            // Another page answered, like one that asks to sign in.
            if (!fresh) throw new Error("not saved")
            old.replaceWith(fresh)
        }
    }

    /** One at a time, so that the last change is the one that stays. */
    async function saveAll() {
        show("saving")
        try {
            for (let entries; (entries = changes()).length > 0;) {
                await send(entries)
                const sent = Object.fromEntries(entries)
                if (sent.status) previousStatus = saved.status
                saved = { ...saved, ...sent }
            }
            show("saved")
        } catch {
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
        else if (!running && isWaiting) show("saved")
        return running
    }

    form.querySelector("[type=submit]").hidden = true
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

    function select(status) {
        form.elements.status.value = status
    }
    function changeStatus() {
        if (unapproval && saved.status === "approved") {
            const asked = read().status
            unapproval.returnValue = ""
            unapproval.showModal()
            unapproval.addEventListener(
                "close",
                () => {
                    select(
                        unapproval.returnValue === "confirm"
                            ? asked
                            : "approved"
                    )
                    save()
                },
                { once: true }
            )
        } else save()
    }
    for (const option of form.elements.status)
        option.addEventListener("change", changeStatus)
    undoButton.addEventListener("click", () => {
        const status = previousStatus
        select(status)
        form.querySelector(`[name=status][value=${status}]`).focus()
        changeStatus()
    })
    retryButton.addEventListener("click", save)
    window.addEventListener("online", save)

    // Leaving or printing waits for what is still to be saved. After a failure,
    // a link goes on and the browser asks before losing the text.
    document.addEventListener(
        "click",
        async (event) => {
            const target = event.target.closest(
                "a[href]:not([target]), [data-print]"
            )
            const isNewTab = event.ctrlKey || event.metaKey || event.shiftKey
            if (!target || isNewTab || hasFailed || changes().length === 0)
                return
            event.preventDefault()
            event.stopImmediatePropagation()
            await save()
            if (!hasFailed) target.click()
        },
        { capture: true }
    )
    window.addEventListener("beforeunload", (event) => {
        if (hasFailed && changes().length > 0) event.preventDefault()
    })
    // Closing the page, or changing apps on the phone, does not wait.
    window.addEventListener("pagehide", () => {
        const entries = changes()
        if (entries.length === 0) return
        // What is on its way may be older: the last one must win.
        request?.abort()
        send(entries, true).catch(() => {})
    })
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") save()
    })
})()
