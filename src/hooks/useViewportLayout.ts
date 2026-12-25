import { useEffect, useRef, useState } from 'react';

export interface ViewportLayoutState {
  width: number;
  height: number;
  /** True for HP Landscape (w > h && w >= 640), Tablet Landscape, and Desktop (w >= 1024). */
  isHorizontal: boolean;
  /** True for HP Portrait and Tablet Portrait (h >= w && w < 1024). */
  isPortrait: boolean;
  /** True for wide Desktop viewports (w >= 1200). */
  isWideDesktop: boolean;
  /** True for compact landscape menus (w >= 768 && h < 820). */
  isCompactLandscapeMenu: boolean;
  /** True for short viewports (h < 640) where board action overlays should float centered. */
  isShortScreen: boolean;
}

export function computeViewportLayout(width: number, height: number): ViewportLayoutState {
  const safeW = Number.isFinite(width) && width > 0 ? width : 390;
  const safeH = Number.isFinite(height) && height > 0 ? height : 844;
  const isHorizontal = (safeW > safeH && safeW >= 640) || safeW >= 1024;
  return {
    width: safeW,
    height: safeH,
    isHorizontal,
    isPortrait: !isHorizontal,
    isWideDesktop: safeW >= 1200,
    isCompactLandscapeMenu: safeW >= 768 && safeH < 820,
    isShortScreen: safeH < 640,
  };
}

/**
 * Calculate the exact square pixel size for the 8x8 diorama board inside a measured container.
 * Uses 0.92 factor in 3D mode to leave safe headroom for the slanted rim, bottom bunting flags,
 * and upright 3D figurines standing on the top row.
 */
export function computeBoardSize(
  containerWidth: number,
  containerHeight: number,
  is3DMode: boolean
): number {
  if (
    !Number.isFinite(containerWidth) ||
    !Number.isFinite(containerHeight) ||
    containerWidth <= 0 ||
    containerHeight <= 0
  ) {
    return 0;
  }
  const factor = is3DMode ? 0.92 : 0.98;
  const raw = Math.floor(Math.min(containerWidth, containerHeight) * factor);
  return Math.max(160, raw);
}

export function useViewportLayout(): ViewportLayoutState {
  const [layout, setLayout] = useState<ViewportLayoutState>(() => {
    if (typeof window === 'undefined') {
      return computeViewportLayout(1024, 768);
    }
    return computeViewportLayout(window.innerWidth, window.innerHeight);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;

    const update = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const next = computeViewportLayout(window.innerWidth, window.innerHeight);
        setLayout((prev) =>
          prev.width === next.width && prev.height === next.height ? prev : next
        );
      });
    };

    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });
    update();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return layout;
}

export interface ElementSize {
  width: number;
  height: number;
}

/**
 * Observes the actual content box size of a DOM wrapper element via ResizeObserver.
 */
export function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState<ElementSize>({ width: 0, height: 0 });
  const [el, setEl] = useState<T | null>(null);

  const setRef = (node: T | null) => {
    ref.current = node;
    setEl((prev) => (prev === node ? prev : node));
  };

  useEffect(() => {
    if (!el) return;

    const measure = (w: number, h: number) => {
      const nextW = Math.max(0, Math.floor(w));
      const nextH = Math.max(0, Math.floor(h));
      setSize((prev) =>
        Math.abs(prev.width - nextW) <= 1 && Math.abs(prev.height - nextH) <= 1
          ? prev
          : { width: nextW, height: nextH }
      );
    };

    const rect = el.getBoundingClientRect();
    measure(rect.width, rect.height);

    if (typeof ResizeObserver === 'undefined') {
      const onResize = () => {
        const r = el.getBoundingClientRect();
        measure(r.width, r.height);
      };
      window.addEventListener('resize', onResize, { passive: true });
      return () => window.removeEventListener('resize', onResize);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const cr = entry.contentRect;
      measure(cr.width, cr.height);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [el]);

  return { ref, setRef, size };
}
