import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

interface BackOverlayEntry {
  id: string;
  close: () => void;
}

interface BackHandlerContextValue {
  registerOverlay: (id: string, close: () => void) => () => void;
  closeTopOverlay: () => boolean;
  hasOpenOverlay: () => boolean;
  overlayCount: number;
}

const BackHandlerContext = createContext<BackHandlerContextValue | null>(null);

export function BackHandlerProvider({ children }: { children: React.ReactNode }) {
  const stackRef = useRef<BackOverlayEntry[]>([]);
  const [overlayCount, setOverlayCount] = useState(0);

  const registerOverlay = useCallback((id: string, close: () => void) => {
    const filtered = stackRef.current.filter((item) => item.id !== id);
    filtered.push({ id, close });
    stackRef.current = filtered;
    setOverlayCount(filtered.length);

    return () => {
      const next = stackRef.current.filter((item) => item.id !== id);
      if (next.length !== stackRef.current.length) {
        stackRef.current = next;
        setOverlayCount(next.length);
      }
    };
  }, []);

  const closeTopOverlay = useCallback((): boolean => {
    const top = stackRef.current[stackRef.current.length - 1];
    if (!top) return false;
    top.close();
    return true;
  }, []);

  const hasOpenOverlay = useCallback(() => stackRef.current.length > 0, []);

  return (
    <BackHandlerContext.Provider
      value={{ registerOverlay, closeTopOverlay, hasOpenOverlay, overlayCount }}
    >
      {children}
    </BackHandlerContext.Provider>
  );
}

export function useBackHandler(): BackHandlerContextValue {
  const ctx = useContext(BackHandlerContext);
  if (!ctx) {
    throw new Error('useBackHandler must be used within BackHandlerProvider');
  }
  return ctx;
}

/**
 * Registers an active modal, drawer, or popover into the centralized LIFO Back stack.
 * Automatically tracks chronological open order so System Back closes the topmost overlay first.
 */
export function useBackCloser(isOpen: boolean, onClose: () => void, debugKey?: string) {
  const { registerOverlay } = useBackHandler();
  const idRef = useRef<string>(
    debugKey ?? `overlay_${Math.random().toString(36).slice(2, 10)}`
  );
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    return registerOverlay(idRef.current, () => closeRef.current());
  }, [isOpen, registerOverlay]);
}
