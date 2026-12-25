export type BackScreen = 'title' | 'lobby' | 'waiting' | 'playing' | 'gameover';

export type BackActionResult =
  | { action: 'close_modal' }
  | { action: 'confirm_exit_match' }
  | { action: 'leave_waiting_room' }
  | { action: 'return_to_menu' }
  | { action: 'prompt_exit_again'; nextLastBackPressAt: number }
  | { action: 'exit_native_app' }
  | { action: 'noop' };

export interface ResolveBackInput {
  hasOpenModal: boolean;
  screen: BackScreen;
  isNativeCapacitor: boolean;
  lastBackPressAt: number | null;
  now: number;
  exitThresholdMs?: number;
}

export const DOUBLE_BACK_EXIT_MS = 2000;

/**
 * Pure priority resolver for system back / swipe-back navigation:
 * 1. Close topmost open Modal / Drawer / Popover first
 * 2. In Match Arena ('playing') -> show Exit Confirmation dialog
 * 3. In Online Waiting Room ('waiting') -> leave/cancel room to Online Lobby
 * 4. In Online Lobby ('lobby') or Podium ('gameover') -> return to Main Menu
 * 5. Already on Main Menu ('title') in native APK -> Double-tap within 2s to exit
 */
export function resolveBackAction({
  hasOpenModal,
  screen,
  isNativeCapacitor,
  lastBackPressAt,
  now,
  exitThresholdMs = DOUBLE_BACK_EXIT_MS,
}: ResolveBackInput): BackActionResult {
  if (hasOpenModal) {
    return { action: 'close_modal' };
  }

  if (screen === 'playing') {
    return { action: 'confirm_exit_match' };
  }

  if (screen === 'waiting') {
    return { action: 'leave_waiting_room' };
  }

  if (screen === 'lobby' || screen === 'gameover') {
    return { action: 'return_to_menu' };
  }

  if (screen === 'title' && isNativeCapacitor) {
    if (
      lastBackPressAt !== null &&
      now >= lastBackPressAt &&
      now - lastBackPressAt <= exitThresholdMs
    ) {
      return { action: 'exit_native_app' };
    }
    return { action: 'prompt_exit_again', nextLastBackPressAt: now };
  }

  return { action: 'noop' };
}

export interface CapacitorListenerHandle {
  remove?: () => void | Promise<void>;
}

export interface CapacitorAppPlugin {
  exitApp?: () => void | Promise<void>;
  addListener?: (
    eventName: string,
    listenerFunc: () => void
  ) => CapacitorListenerHandle | Promise<CapacitorListenerHandle>;
}

export interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    App?: CapacitorAppPlugin;
  };
}

export interface CapacitorWindowLike {
  Capacitor?: CapacitorGlobal;
}

export function getCapacitorObject(
  win: CapacitorWindowLike | undefined = typeof window !== 'undefined'
    ? (window as unknown as CapacitorWindowLike)
    : undefined
): CapacitorGlobal | undefined {
  return win?.Capacitor;
}

export function isCapacitorNative(
  win: CapacitorWindowLike | undefined = typeof window !== 'undefined'
    ? (window as unknown as CapacitorWindowLike)
    : undefined
): boolean {
  try {
    return Boolean(getCapacitorObject(win)?.isNativePlatform?.());
  } catch {
    return false;
  }
}

export function exitCapacitorApp(
  win: CapacitorWindowLike | undefined = typeof window !== 'undefined'
    ? (window as unknown as CapacitorWindowLike)
    : undefined
): boolean {
  try {
    const exitFn = getCapacitorObject(win)?.Plugins?.App?.exitApp;
    if (typeof exitFn === 'function') {
      void exitFn();
      return true;
    }
  } catch {
    // Ignore native exit errors on non-native environments
  }
  return false;
}

export function attachCapacitorBackListener(
  onBack: () => void,
  win: CapacitorWindowLike | undefined = typeof window !== 'undefined'
    ? (window as unknown as CapacitorWindowLike)
    : undefined
): () => void {
  const appPlugin = getCapacitorObject(win)?.Plugins?.App;
  if (!appPlugin || typeof appPlugin.addListener !== 'function') {
    return () => {};
  }

  let disposed = false;
  let resolvedHandle: CapacitorListenerHandle | null = null;

  try {
    const maybePromise = appPlugin.addListener('backButton', () => {
      if (!disposed) onBack();
    });

    if (maybePromise && typeof (maybePromise as Promise<CapacitorListenerHandle>).then === 'function') {
      void (maybePromise as Promise<CapacitorListenerHandle>)
        .then((handle) => {
          if (disposed) {
            void handle?.remove?.();
          } else {
            resolvedHandle = handle;
          }
        })
        .catch(() => {});
    } else {
      resolvedHandle = maybePromise as CapacitorListenerHandle;
    }
  } catch {
    return () => {};
  }

  return () => {
    disposed = true;
    try {
      void resolvedHandle?.remove?.();
    } catch {
      // Ignore cleanup errors
    }
  };
}
