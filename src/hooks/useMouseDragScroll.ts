import { useRef, useEffect, useCallback } from 'react';

interface UseMouseDragScrollOptions {
  dragSpeed?: number;
  onScroll?: () => void;
}

export function useMouseDragScroll<T extends HTMLElement = HTMLDivElement>(options: UseMouseDragScrollOptions = {}) {
  const containerRef = useRef<T | null>(null);
  const isDraggingRef = useRef(false);
  const { dragSpeed = 1 } = options;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let isDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let hasMoved = false;

    const onMouseDown = (e: MouseEvent) => {
      // Only primary mouse button (left click)
      if (e.button !== 0) return;

      // Don't drag if clicking interactive elements
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea, [role="button"], .no-drag, [data-no-drag]')) {
        return;
      }

      isDown = true;
      hasMoved = false;
      startX = e.pageX;
      startScrollLeft = el.scrollLeft;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDown) return;
      const currentX = e.pageX;
      const walk = (currentX - startX) * dragSpeed;

      if (!hasMoved && Math.abs(currentX - startX) > 5) {
        hasMoved = true;
        isDraggingRef.current = true;
        el.style.cursor = 'grabbing';
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'grabbing';
      }

      if (hasMoved) {
        el.scrollLeft = startScrollLeft - walk;
        e.preventDefault();
      }
    };

    const onMouseUp = () => {
      if (!isDown) return;
      isDown = false;
      el.style.cursor = '';
      document.body.style.removeProperty('user-select');
      document.body.style.removeProperty('cursor');

      if (hasMoved) {
        setTimeout(() => {
          isDraggingRef.current = false;
        }, 80);
      } else {
        isDraggingRef.current = false;
      }
    };

    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      document.body.style.removeProperty('user-select');
      document.body.style.removeProperty('cursor');
    };
  }, [dragSpeed]);

  return { containerRef, isDraggingRef };
}

/**
 * Attaches mouse drag-to-scroll to an arbitrary HTML element
 */
export function attachMouseDragScroll(
  el: HTMLElement, 
  isDraggingRef?: React.MutableRefObject<boolean>,
  dragSpeed: number = 1
): () => void {
  let isDown = false;
  let startX = 0;
  let startScrollLeft = 0;
  let hasMoved = false;

  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea, [role="button"], .no-drag, [data-no-drag]')) {
      return;
    }

    isDown = true;
    hasMoved = false;
    startX = e.pageX;
    startScrollLeft = el.scrollLeft;
  };

  const onMouseMove = (e: MouseEvent) => {
    if (!isDown) return;
    const currentX = e.pageX;
    const walk = (currentX - startX) * dragSpeed;

    if (!hasMoved && Math.abs(currentX - startX) > 5) {
      hasMoved = true;
      if (isDraggingRef) isDraggingRef.current = true;
      el.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'grabbing';
    }

    if (hasMoved) {
      el.scrollLeft = startScrollLeft - walk;
      e.preventDefault();
    }
  };

  const onMouseUp = () => {
    if (!isDown) return;
    isDown = false;
    el.style.cursor = '';
    document.body.style.removeProperty('user-select');
    document.body.style.removeProperty('cursor');

    if (hasMoved) {
      setTimeout(() => {
        if (isDraggingRef) isDraggingRef.current = false;
      }, 80);
    } else {
      if (isDraggingRef) isDraggingRef.current = false;
    }
  };

  el.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  return () => {
    el.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    document.body.style.removeProperty('user-select');
    document.body.style.removeProperty('cursor');
  };
}
