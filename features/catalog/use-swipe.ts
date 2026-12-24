interface SwipeHandlers {
  onSwipeLeft: () => void
  onSwipeRight: () => void
}

/** How far a finger has to travel, in pixels. */
const SWIPE_DISTANCE = 50
/** How far it travels before the gesture counts as sideways rather than a scroll. */
const DRAG_DISTANCE = 10

/**
 * Returns a ref for the element to swipe on. It adds its own listeners because React's touch
 * listeners are passive, and only an active one can stop the page from moving during a swipe.
 */
export function useSwipe({ onSwipeLeft, onSwipeRight }: SwipeHandlers) {
  return (element: HTMLElement | null) => {
    if (!element) return
    let start: Touch | null = null
    let isSideways = false

    const onTouchStart = (event: TouchEvent) => {
      start = event.touches[0]
      isSideways = false
    }
    const onTouchMove = (event: TouchEvent) => {
      if (!start) return
      const { x, y } = distance(start, event.touches[0])
      if (Math.abs(x) > DRAG_DISTANCE && Math.abs(x) > Math.abs(y)) isSideways = true
      if (isSideways) event.preventDefault()
    }
    const onTouchEnd = (event: TouchEvent) => {
      if (!start) return
      const { x, y } = distance(start, event.changedTouches[0])
      start = null
      if (Math.abs(x) < SWIPE_DISTANCE || Math.abs(x) <= Math.abs(y)) return
      if (x < 0) onSwipeLeft()
      else onSwipeRight()
    }
    const onTouchCancel = () => {
      start = null
    }

    element.addEventListener("touchstart", onTouchStart, { passive: true })
    element.addEventListener("touchmove", onTouchMove, { passive: false })
    element.addEventListener("touchend", onTouchEnd, { passive: true })
    element.addEventListener("touchcancel", onTouchCancel, { passive: true })
    return () => {
      element.removeEventListener("touchstart", onTouchStart)
      element.removeEventListener("touchmove", onTouchMove)
      element.removeEventListener("touchend", onTouchEnd)
      element.removeEventListener("touchcancel", onTouchCancel)
    }
  }
}

function distance(from: Touch, to: Touch) {
  return { x: to.clientX - from.clientX, y: to.clientY - from.clientY }
}
