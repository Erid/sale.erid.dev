import { useRef, useCallback } from "react";

interface SwipeHandlers {
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
}

interface UseSwipeOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  threshold?: number;
}

export function useSwipe({
  onSwipeLeft,
  onSwipeRight,
  threshold = 50,
}: UseSwipeOptions): SwipeHandlers {
  const startX = useRef<number | null>(null);
  const startY = useRef<number | null>(null);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (startX.current === null || startY.current === null) return;
    const dx = e.touches[0].clientX - startX.current;
    const dy = e.touches[0].clientY - startY.current;
    // Only prevent default scroll when horizontal movement dominates
    if (Math.abs(dx) > Math.abs(dy)) {
      e.preventDefault();
    }
  }, []);

  const onTouchEnd = useCallback(
    (e?: React.TouchEvent) => {
      if (startX.current === null || startY.current === null) return;

      const changedTouches = (e as React.TouchEvent | undefined)?.changedTouches;
      const endX = changedTouches?.[0]?.clientX ?? startX.current;
      const endY = changedTouches?.[0]?.clientY ?? startY.current;

      const dx = endX - startX.current;
      const dy = endY - startY.current;

      // Only trigger if horizontal movement dominates and meets threshold
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) >= threshold) {
        if (dx < 0) {
          onSwipeLeft?.();
        } else {
          onSwipeRight?.();
        }
      }

      startX.current = null;
      startY.current = null;
    },
    [onSwipeLeft, onSwipeRight, threshold]
  );

  return { onTouchStart, onTouchMove, onTouchEnd: () => onTouchEnd() };
}
