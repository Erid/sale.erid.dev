import { useRef, useCallback, useEffect } from "react"

interface UseSwipeOptions {
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeDown?: () => void
  onSwipeUp?: () => void
  threshold?: number
}

/**
 * Hook to detect swipes on a DOM element.
 *
 * Returns a callback ref to attach to the target element. We attach native
 * (non-passive) touch listeners so we can call preventDefault() on horizontal
 * moves without breaking vertical scrolling. React's synthetic touch events
 * are attached as passive listeners, which causes a console warning and
 * silently ignores preventDefault().
 */
export function useSwipe<T extends HTMLElement = HTMLElement>({
  onSwipeLeft,
  onSwipeRight,
  onSwipeDown,
  onSwipeUp,
  threshold = 50,
}: UseSwipeOptions) {
  const nodeRef = useRef<T | null>(null)
  const startX = useRef<number | null>(null)
  const startY = useRef<number | null>(null)
  const isHorizontal = useRef<boolean>(false)

  // Keep latest callbacks in refs so we can mount listeners once.
  const cbsRef = useRef({
    onSwipeLeft,
    onSwipeRight,
    onSwipeDown,
    onSwipeUp,
    threshold,
  })
  useEffect(() => {
    cbsRef.current = {
      onSwipeLeft,
      onSwipeRight,
      onSwipeDown,
      onSwipeUp,
      threshold,
    }
  }, [onSwipeLeft, onSwipeRight, onSwipeDown, onSwipeUp, threshold])

  const attach = useCallback((node: T | null) => {
    // Detach from previous node
    const prev = nodeRef.current
    if (
      prev &&
      (prev as unknown as { __swipeCleanup?: () => void }).__swipeCleanup
    ) {
      ;(prev as unknown as { __swipeCleanup?: () => void }).__swipeCleanup!()
      delete (prev as unknown as { __swipeCleanup?: () => void }).__swipeCleanup
    }
    nodeRef.current = node
    if (!node) return

    const onTouchStart = (e: TouchEvent) => {
      startX.current = e.touches[0].clientX
      startY.current = e.touches[0].clientY
      isHorizontal.current = false
    }

    const onTouchMove = (e: TouchEvent) => {
      if (startX.current === null || startY.current === null) return
      const dx = e.touches[0].clientX - startX.current
      const dy = e.touches[0].clientY - startY.current
      // Once we've decided this gesture is horizontal, keep preventing default
      // so the browser doesn't try to scroll mid-swipe.
      if (
        isHorizontal.current ||
        (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy))
      ) {
        isHorizontal.current = true
        e.preventDefault()
      }
    }

    const onTouchEnd = (e: TouchEvent) => {
      if (startX.current === null || startY.current === null) return
      const endX = e.changedTouches[0].clientX
      const endY = e.changedTouches[0].clientY
      const dx = endX - startX.current
      const dy = endY - startY.current
      const { onSwipeLeft, onSwipeRight, onSwipeDown, onSwipeUp, threshold } =
        cbsRef.current

      if (Math.abs(dx) > Math.abs(dy)) {
        if (Math.abs(dx) >= threshold) {
          if (dx < 0) onSwipeLeft?.()
          else onSwipeRight?.()
        }
      } else {
        if (Math.abs(dy) >= threshold) {
          if (dy < 0) onSwipeUp?.()
          else onSwipeDown?.()
        }
      }

      startX.current = null
      startY.current = null
      isHorizontal.current = false
    }

    // passive: false on move so we can preventDefault during a horizontal swipe.
    node.addEventListener("touchstart", onTouchStart, { passive: true })
    node.addEventListener("touchmove", onTouchMove, { passive: false })
    node.addEventListener("touchend", onTouchEnd, { passive: true })
    node.addEventListener("touchcancel", onTouchEnd, { passive: true })

    const cleanup = () => {
      node.removeEventListener("touchstart", onTouchStart)
      node.removeEventListener("touchmove", onTouchMove)
      node.removeEventListener("touchend", onTouchEnd)
      node.removeEventListener("touchcancel", onTouchEnd)
    }
    ;(node as unknown as { __swipeCleanup?: () => void }).__swipeCleanup =
      cleanup
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const node = nodeRef.current as unknown as {
        __swipeCleanup?: () => void
      } | null
      if (node && node.__swipeCleanup) {
        node.__swipeCleanup()
        delete node.__swipeCleanup
      }
    }
  }, [])

  return attach
}
