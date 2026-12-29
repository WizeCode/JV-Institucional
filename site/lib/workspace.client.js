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
    // Of what is open: going back, the browser changes its own before the page does.
    let address = location.href
    // What the list is asked for: this and what is in the search box.
    let status = search.form.elements.status.value
    let recordRequest
    // Only while the list is on its way.
    let listRequest
    let typing
    // On a phone, where the list was when a Cadastro took its place.
    let listScroll = 0

    const isWide = () => matchMedia("(width >= 51.3125rem)").matches
    const links = () => [...results.querySelectorAll("[data-rows] [data-open]")]
    const boxes = () => [...results.querySelectorAll("input[name=id]")]
    const isOpen = ({ pathname }) => pathname === new URL(address).pathname

    const parse = async (response) =>
        new DOMParser().parseFromString(await response.text(), "text/html")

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
    function changeStatus(page) {
        const id = new URL(address).pathname.split("/").pop()
        const old = document.getElementById(`status-${id}`)
        const fresh = page.getElementById(`status-${id}`)
        // What is on its way may be older, and a Cadastro that is not in the list
        // may still count.
        if (listRequest || !old || !fresh) return updateList()
        const from = old.dataset.status
        const to = fresh.dataset.status
        if (from === to) return
        old.replaceWith(fresh)
        for (const [each, change] of [
            [from, -1],
            [to, 1],
        ]) {
            const count = results.querySelector(`[data-count=${each}]`)
            count.textContent = String(Number(count.textContent) + change)
        }
    }

    /** Whether nothing of the open Cadastro would be lost by leaving it. */
    async function settle() {
        while (review?.isUnsaved()) {
            await review.save()
            if (review.isFailing()) return false
        }
        return true
    }

    function startRecord() {
        enableScript(record)
        const form = record.querySelector("[data-review]")
        review = form && startReview(form, changeStatus)
        updateToggle()
        markOpen()
    }

    async function openRecord(url, { isBack = false } = {}) {
        recordRequest?.abort()
        const request = (recordRequest = new AbortController())
        try {
            const page = await parse(
                await fetch(url, { signal: request.signal })
            )
            const fresh = page.querySelector("[data-record]")
            if (!fresh) throw new Error("not a page of the Painel")
            // Something may have been written while the other one was coming.
            const isSettled = await settle()
            if (request.signal.aborted) return
            if (!isSettled) {
                if (isBack) history.pushState(null, "", address)
                return
            }
            const focused = document.activeElement
            const wasInRecord = record.contains(focused)
            const left = links().find(isOpen)
            const { view } = page.querySelector("[data-workspace]").dataset
            if (workspace.dataset.view === "list") listScroll = scrollY
            if (!isBack) history.pushState(null, "", url)
            address = url
            record.replaceWith(fresh)
            record = fresh
            workspace.dataset.view = view
            startRecord()
            // Opening it may have taken it out of the new ones.
            if (review) changeStatus(page)

            if (!isWide()) scrollTo(0, view === "list" ? listScroll : 0)
            const current = links().find(isOpen)
            if (isWide()) current?.scrollIntoView({ block: "nearest" })
            // The focus must not be lost with what was replaced or hidden.
            if (wasInRecord || !focused.checkVisibility()) {
                const same = document.getElementById(focused.id || "none")
                const isUsable =
                    same?.checkVisibility() && same.matches("[href], button")
                const target = isUsable
                    ? same
                    : (record.querySelector("h1") ?? left)
                target?.focus({ preventScroll: true })
            }
        } catch {
            // The browser goes by itself: to the sign in page, or to say why not.
            if (!request.signal.aborted) location.assign(url)
        }
    }

    /** Asks for the list again, as the search box and the filter are now. */
    async function updateList() {
        clearTimeout(typing)
        listRequest?.abort()
        const request = (listRequest = new AbortController())
        try {
            const response = await fetch("/painel", {
                method: "POST",
                body: new URLSearchParams({ q: search.value, status }),
                redirect: "manual",
                signal: request.signal,
            })
            // The sign in expired: the browser goes by itself to do it again.
            if (
                response.type === "opaqueredirect" ||
                [401, 403].includes(response.status)
            )
                return location.reload()
            const page = await parse(response)
            const fresh = page.querySelector("[data-results]")
            if (!fresh) throw new Error("not a page of the Painel")
            if (request.signal.aborted) return
            const focused = document.activeElement
            const hadFocus = results.contains(focused)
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
            if (hadFocus)
                (document.getElementById(focused.id) ?? search).focus()
            failure.hidden = true
            // With a Cadastro open, the address is the one of the Cadastro.
            if (new URL(address).pathname === "/painel") {
                const query =
                    status && !search.value.trim() ? `?status=${status}` : ""
                address = new URL(`/painel${query}`, address).href
                history.replaceState(null, "", address)
            }
        } catch {
            if (!request.signal.aborted) failure.hidden = false
        } finally {
            if (listRequest === request) listRequest = undefined
        }
    }

    // Leaving or printing waits for what is still to be saved. After a failure,
    // the browser goes on by itself, and asks before losing the text.
    document.addEventListener(
        "click",
        async (event) => {
            const target = event.target.closest(
                "a[href]:not([target], [href^='#']), [data-print], [type=submit]"
            )
            const isNewTab = event.ctrlKey || event.metaKey || event.shiftKey
            if (!target || isNewTab) return
            // The list changes without leaving the Cadastro.
            if (target.form?.matches("[data-list-form]")) return
            if (target.matches("[data-clear-search]")) {
                event.preventDefault()
                search.value = ""
                updateList()
            } else if (target.matches("[data-open]") && isOpen(target)) {
                event.preventDefault()
                recordRequest?.abort()
            } else if (review?.isUnsaved()) {
                if (review.isFailing()) return
                event.preventDefault()
                event.stopImmediatePropagation()
                if (await settle()) target.click()
            } else if (target.matches("[data-open]")) {
                event.preventDefault()
                openRecord(target.href)
            }
        },
        { capture: true }
    )
    document.addEventListener("submit", (event) => {
        if (!event.target.matches("[data-list-form]")) return
        event.preventDefault()
        if (event.submitter?.name === "status") status = event.submitter.value
        updateList()
    })
    search.addEventListener("input", () => {
        clearTimeout(typing)
        typing = setTimeout(updateList, TYPING_PAUSE)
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
        const url = location.href
        // Only another part of the same page, or giving up on another one.
        if (isOpen(location)) {
            recordRequest?.abort()
            address = url
        } else if (await settle()) openRecord(url, { isBack: true })
        // It could not be saved: the Cadastro stays open, with the text.
        else history.pushState(null, "", address)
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
