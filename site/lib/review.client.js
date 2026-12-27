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

    const optionOf = (status) =>
        form.querySelector(`[name=status][value=${status}]`)
    const labelOf = (status) =>
        optionOf(status).parentElement.textContent.trim()

    // What was asked for. The one marked may still be waiting for the dialog.
    let chosen = form.elements.status.value
    const read = () => ({ status: chosen, note: note.value })

    // What the server has. A field is unknown from when it is sent until the answer
    // comes, and it stays so after a failure: it may have been saved all the same.
    let saved = read()
    let savedStatus = chosen
    // Before the last change of status, to go back to it.
    let previousStatus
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
        undoButton.hidden = state !== "saved" || !previousStatus
        if (previousStatus)
            undoButton.textContent = `${form.dataset.undo} ${labelOf(previousStatus)}`
    }

    function send(entries, isLeaving = false) {
        request = new AbortController()
        return fetch(location.pathname, {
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
                for (const [name] of entries) saved[name] = undefined
                await refresh(await send(entries))
                Object.assign(saved, Object.fromEntries(entries))
                if (saved.status !== savedStatus) {
                    previousStatus = savedStatus
                    savedStatus = saved.status
                }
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

    function choose(status) {
        form.elements.status.value = status
        chosen = status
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
    for (const option of form.elements.status)
        option.addEventListener("change", () => changeStatus(option.value))
    undoButton.addEventListener("click", () => {
        const status = previousStatus
        // The button goes away, and the focus with it.
        optionOf(status).focus()
        changeStatus(status)
    })
    retryButton.addEventListener("click", () => {
        message.focus()
        save()
    })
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
            if (
                !target ||
                isNewTab ||
                state === "failed" ||
                changes().length === 0
            )
                return
            event.preventDefault()
            event.stopImmediatePropagation()
            await save()
            if (state !== "failed") target.click()
        },
        { capture: true }
    )
    window.addEventListener("beforeunload", (event) => {
        if ((hasFailed || !navigator.onLine) && changes().length > 0)
            event.preventDefault()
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
