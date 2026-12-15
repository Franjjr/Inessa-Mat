/* The on-screen keypads (numbers and letters) on a short screen. */
/** Scrolls the PAGE, as little as needed, so that a keypad wholly under the bottom edge of the window comes into sight
    (its top stays in sight when it is taller than the window). Only the window scrolls, never a box inside the page:
    scrollIntoView also scrolled the board of a lesson, which hid the exercise, «Comprobar» and «No lo sé» above the
    keypad at 1000 × 490 (the try then had nothing to answer with in sight). */
export function bringIntoWindow(el: HTMLElement): void {
  const r = el.getBoundingClientRect()
  if (r.top < window.innerHeight) return
  const by = Math.min(r.bottom - window.innerHeight + 8, r.top)
  if (by > 0) window.scrollBy?.({ top: by })
}
