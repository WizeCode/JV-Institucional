// Changes the list and the open Cadastro without reloading the page, so that the
// search, the selection and the place in the list stay. See panel-workspace.astro.
;(() => {
    const workspace = document.querySelector("[data-workspace]")
    if (!workspace) return

    const TYPING_PAUSE = 300
    const search = document.querySelector("#search")
    const failure = document.querySelector("[data-list-failed]")
    let record = workspace.querySelector("[data-record]")
    let results = workspace.querySelector("[data-results]")
    let review
    // Of the open Cadastro: the browser changes its own before the page does.
    let address = location.href
    let recordRequest
    let listRequest
    let typing
    // On a phone, where the list was when a Cadastro took its place.
    let listScroll = 0

    const isWide = () => matchMedia("(width >= 51.3125rem)").matches
    const links = () => [...results.querySelectorAll("[data-rows] [data-open]")]
    const boxes = () => [...results.querySelectorAll("input[name=id]")]
    const isOpen = (link) => link.pathname === location.pathname

    async function read(url, options) {
        const response = await fetch(url, options)
        return new DOMParser().parseFromString(
            await response.text(),
            "text/html"
        )
    }

    /** The buttons for the Cadastros around the open one, as the list shows them. */
    function updateSteps() {
        const steps = record.querySelector("[data-steps]")
        if (!steps) return
        const all = links()
        const position = all.findIndex(isOpen)
        steps.querySelector("[data-position]").textContent =
            position < 0
                ? steps.dataset.absent
                : `${position + 1} ${steps.dataset.of} ${all.length}`
        for (const [id, target] of [
            ["#previous-record", position > 0 && all[position - 1]],
            ["#next-record", position >= 0 && all[position + 1]],
        ]) {
            const step = steps.querySelector(id)
            if (target) {
                step.href = target.href
                step.removeAttribute("aria-disabled")
            } else {
                step.setAttribute("aria-disabled", "true")
                step.removeAttribute("href")
            }
        }
    }

    function updateSelection() {
        const form = results.querySelector("[data-selection]")
        if (!form) return
        const all = boxes()
        const count = all.filter((box) => box.checked).length
        const every = results.querySelector("[data-select-all]")
        every.checked = count === all.length
        every.indeterminate = count > 0 && count < all.length
        form.hidden = count === 0
        form.querySelector("[data-selected]").textContent =
            `${count} ${count === 1 ? form.dataset.one : form.dataset.many}`
        form.querySelector("[data-print-count]").textContent =
            `${form.dataset.printLabel} ${count}`
    }

    function updateToggle() {
        const toggle = record.querySelector("[data-toggle-list]")
        const isClosed = workspace.hasAttribute("data-solo")
        toggle.setAttribute("aria-expanded", String(!isClosed))
        toggle.querySelector("span").textContent = isClosed
            ? toggle.dataset.openList
            : toggle.dataset.close
    }

    function markOpen() {
        for (const link of links()) {
            if (isOpen(link)) link.setAttribute("aria-current", "page")
            else link.removeAttribute("aria-current")
        }
        updateSteps()
    }

    /** The list keeps the Cadastro where it was, with the status it has now. */
    function changeStatus(id, from, to, page) {
        const old = document.getElementById(`status-${id}`)
        const fresh = page.getElementById(`status-${id}`)
        if (!old || !fresh) return
        old.replaceWith(fresh)
        for (const [status, change] of [
            [from, -1],
            [to, 1],
        ]) {
            const count = results.querySelector(`[data-count=${status}]`)
            count.textContent = String(Number(count.textContent) + change)
        }
    }

    function startRecord() {
        enableScript(record)
        const form = record.querySelector("[data-review]")
        const id = location.pathname.split("/").pop()
        review =
            form && startReview(form, (...change) => changeStatus(id, ...change))
        updateToggle()
        markOpen()
    }

    async function openRecord(url, { isBack = false } = {}) {
        recordRequest?.abort()
        const request = (recordRequest = new AbortController())
        try {
            const page = await read(url, { signal: request.signal })
            const fresh = page.querySelector("[data-record]")
            if (!fresh) throw new Error("not a page of the Painel")
            if (request.signal.aborted) return
            const focused = document.activeElement
            const wasInRecord = record.contains(focused)
            const { view } = page.querySelector("[data-workspace]").dataset
            if (workspace.dataset.view === "list") listScroll = scrollY
            if (!isBack) history.pushState(null, "", url)
            address = location.href
            record.replaceWith(fresh)
            record = fresh
            workspace.dataset.view = view
            startRecord()

            if (!isWide()) scrollTo(0, view === "list" ? listScroll : 0)
            const current = links().find(isOpen)
            if (isWide()) current?.scrollIntoView({ block: "nearest" })
            // The focus must not be lost with what was replaced or hidden.
            if (wasInRecord || !focused.checkVisibility()) {
                const same = document.getElementById(focused.id || "none")
                const isUsable =
                    same?.checkVisibility() && same.matches("[href], button")
                const target = isUsable ? same : record.querySelector("h1")
                target?.focus({ preventScroll: true })
            }
        } catch {
            // The browser goes by itself: to the sign in page, or to say why not.
            if (!request.signal.aborted) location.assign(url)
        }
    }

    async function updateList(url, options) {
        clearTimeout(typing)
        listRequest?.abort()
        const request = (listRequest = new AbortController())
        try {
            const page = await read(url, { ...options, signal: request.signal })
            const fresh = page.querySelector("[data-results]")
            if (!fresh) throw new Error("not a page of the Painel")
            if (request.signal.aborted) return
            const focusedId =
                results.contains(document.activeElement) &&
                document.activeElement.id
            const selected = new Set(
                boxes()
                    .filter((box) => box.checked)
                    .map((box) => box.value)
            )
            results.replaceWith(fresh)
            results = fresh
            enableScript(results)
            // What the list no longer shows is no longer selected.
            for (const box of boxes()) box.checked = selected.has(box.value)
            updateSelection()
            markOpen()
            if (focusedId) document.getElementById(focusedId)?.focus()
            failure.hidden = true
        } catch {
            if (!request.signal.aborted) failure.hidden = false
        }
    }

    // Leaving or printing waits for what is still to be saved. After a failure,
    // the browser goes on by itself, and asks before losing the text.
    document.addEventListener(
        "click",
        async (event) => {
            const target = event.target.closest(
                "a[href]:not([target]), [data-print], [type=submit]"
            )
            const isNewTab = event.ctrlKey || event.metaKey || event.shiftKey
            if (!target || isNewTab) return
            if (review?.isUnsaved()) {
                if (review.isFailing()) return
                event.preventDefault()
                event.stopImmediatePropagation()
                await review.save()
                if (!review.isFailing()) target.click()
            } else if (target.matches("[data-open]")) {
                event.preventDefault()
                openRecord(target.href)
            } else if (target.matches("[data-list-link]")) {
                event.preventDefault()
                if (target.matches("[data-clear-search]")) search.value = ""
                // With a Cadastro open, the address is the one of the Cadastro.
                if (location.pathname === "/painel")
                    history.replaceState(null, "", target.href)
                updateList(target.href)
            }
        },
        { capture: true }
    )
    document.addEventListener("submit", (event) => {
        const form = event.target
        if (!form.matches("[data-list-form]")) return
        event.preventDefault()
        updateList(form.action, {
            method: "POST",
            body: new URLSearchParams(new FormData(form, event.submitter)),
        })
    })
    search.addEventListener("input", () => {
        clearTimeout(typing)
        typing = setTimeout(() => search.form.requestSubmit(), TYPING_PAUSE)
    })

    workspace.addEventListener("click", (event) => {
        if (event.target.closest("[data-toggle-list]")) {
            workspace.toggleAttribute("data-solo")
            updateToggle()
        }
        if (event.target.closest("[data-clear-selection]")) {
            for (const box of boxes()) box.checked = false
            updateSelection()
            results.querySelector("[data-select-all]").focus()
        }
    })
    workspace.addEventListener("change", (event) => {
        if (event.target.matches("[data-select-all]"))
            for (const box of boxes()) box.checked = event.target.checked
        if (event.target.matches("[data-select-all], input[name=id]"))
            updateSelection()
    })

    window.addEventListener("popstate", async () => {
        await review?.save()
        // It could not be saved: the Cadastro stays open, with the text.
        if (review?.isUnsaved()) history.pushState(null, "", address)
        else openRecord(location.href, { isBack: true })
    })
    window.addEventListener("beforeunload", (event) => {
        if (review?.isAtRisk()) event.preventDefault()
    })
    // Closing the page, or changing apps on the phone, does not wait.
    window.addEventListener("pagehide", () => review?.leave())
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") review?.save()
    })
    window.addEventListener("online", () => review?.save())
    // Going back to the page, the browser may bring the boxes checked.
    window.addEventListener("pageshow", updateSelection)

    startRecord()
    updateSelection()
})()
