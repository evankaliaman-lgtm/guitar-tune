import { useCallback, useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
  removeEventListener?: (type: 'release', listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

export interface UseWakeLockReturn {
  isSupported: boolean;
  isActive: boolean;
}

/**
 * Keeps the device screen awake while the tuner is active using the Screen Wake Lock API,
 * automatically re-acquiring the lock whenever the app returns to the foreground.
 */
export function useWakeLock(enabled: boolean = true): UseWakeLockReturn {
  const isSupported =
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    typeof (navigator as NavigatorWithWakeLock).wakeLock?.request === 'function';

  const [isActive, setIsActive] = useState<boolean>(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const enabledRef = useRef<boolean>(enabled);
  enabledRef.current = enabled;

  const releaseWakeLock = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (!sentinel) {
      setIsActive(false);
      return;
    }

    try {
      if (!sentinel.released) {
        await sentinel.release();
      }
    } catch {
      // Ignore release errors when browser already dropped the lock.
    } finally {
      setIsActive(false);
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (!isSupported || !enabledRef.current) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return;
    }
    if (sentinelRef.current && !sentinelRef.current.released) {
      setIsActive(true);
      return;
    }

    try {
      const nav = navigator as NavigatorWithWakeLock;
      const sentinel = await nav.wakeLock?.request('screen');
      if (!sentinel) return;

      // If disabled or hidden while awaiting request, release immediately.
      if (
        !enabledRef.current ||
        (typeof document !== 'undefined' && document.visibilityState !== 'visible')
      ) {
        await sentinel.release().catch(() => {});
        return;
      }

      const handleRelease = () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
        }
        setIsActive(false);
      };

      sentinel.addEventListener?.('release', handleRelease);
      sentinelRef.current = sentinel;
      setIsActive(true);
    } catch {
      // Silently ignore rejected wake lock (e.g., battery saver or unsupported WebView).
      setIsActive(false);
    }
  }, [isSupported]);

  useEffect(() => {
    if (!isSupported) return;

    if (enabled) {
      void requestWakeLock();
    } else {
      void releaseWakeLock();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && enabledRef.current) {
        void requestWakeLock();
      } else if (document.visibilityState === 'hidden') {
        void releaseWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void releaseWakeLock();
    };
  }, [enabled, isSupported, releaseWakeLock, requestWakeLock]);

  return {
    isSupported,
    isActive,
  };
}
