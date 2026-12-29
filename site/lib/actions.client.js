// What the browser only does with a script: print, copy, and show the parts that
// need one. The three `.client.js` files are one script: see panel-script.ts.

/** Shows what only works with a script, and hides what only serves without one. */
function enableScript(root) {
    for (const part of root.querySelectorAll("[data-needs-script]"))
        part.hidden = false
    for (const part of root.querySelectorAll("[data-without-script]"))
        part.hidden = true
}

async function copyCpf(button) {
    const text = button.querySelector("span")
    const label = (button.dataset.label ??= text.textContent)
    const cpf = document.querySelector("[data-cpf]").textContent.trim()
    const isCopied = await navigator.clipboard.writeText(cpf).then(
        () => true,
        () => false
    )
    text.textContent = isCopied ? button.dataset.done : button.dataset.failed
    setTimeout(() => {
        text.textContent = label
    }, 2000)
}

enableScript(document)
document.addEventListener("click", (event) => {
    if (event.target.closest("[data-print]")) window.print()
    const copy = event.target.closest("[data-copy]")
    if (copy) copyCpf(copy)
})
