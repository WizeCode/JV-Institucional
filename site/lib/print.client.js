// Opens the print dialog of the browser, which a button cannot do without a script.
for (const button of document.querySelectorAll("[data-print]")) {
    button.hidden = false
    button.addEventListener("click", () => window.print())
}
