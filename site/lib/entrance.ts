/** Slows down at the end, as something that settles into place. */
export const EASING = "cubic-bezier(0.22, 1, 0.36, 1)"

/**
 * Runs `enter` once, when `share` of the element comes into view. Until then the
 * element waits unseen, through `data-waiting` (globals.css). What is already on
 * screen when the page opens stays as it is: hiding it would make it blink. With
 * reduced motion or without JavaScript nothing is ever hidden.
 */
export function onEntrance(
    element: HTMLElement,
    share: number,
    enter: () => void
) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let isFirst = true
    const observer = new IntersectionObserver(
        (entries) => {
            const { isIntersecting, intersectionRatio } = entries.at(-1)!
            if (isFirst) {
                isFirst = false
                if (isIntersecting) observer.disconnect()
                else element.dataset.waiting = ""
                return
            }
            if (intersectionRatio < share) return
            observer.disconnect()
            delete element.dataset.waiting
            enter()
        },
        { threshold: [0, share] }
    )
    observer.observe(element)
}

/**
 * Counts from zero up to the number written in the element, keeping what is around
 * it ("+7.000", "40%"). The page always comes with the final text, and gets that
 * same text back at the end.
 */
export function countUp(element: HTMLElement, duration: number, delay = 0) {
    const text = element.textContent
    const [digits] = text.match(/\d[\d.]*/) ?? []
    if (!digits) return
    const total = Number(digits.replaceAll(".", ""))
    const start = performance.now() + delay
    // The final width from the start: nothing around the number moves.
    element.style.minWidth = `${element.offsetWidth}px`

    const draw = (now: number) => {
        const progress = Math.min(Math.max((now - start) / duration, 0), 1)
        if (progress === 1) {
            element.textContent = text
            element.style.minWidth = ""
            return
        }
        const value = Math.floor(total * (1 - (1 - progress) ** 3))
        element.textContent = text.replace(
            digits,
            value.toLocaleString("pt-BR")
        )
        requestAnimationFrame(draw)
    }
    draw(performance.now())
}
