import type { PlatformCapabilities } from "@hari-home-ai/shared-types";

/**
 * Honest browser capability detection.
 * The PWA never promises always-on wake-word monitoring, dependable screen-off
 * microphone listening, or unrestricted background audio capture.
 */
export function detectPwaCapabilities(): PlatformCapabilities {
  const isBrowser = typeof window !== "undefined";
  const hasMediaDevices = isBrowser && Boolean(navigator.mediaDevices?.getUserMedia);
  const hasPush = isBrowser && "serviceWorker" in navigator && "PushManager" in window;

  return {
    activeSessionMicrophone: hasMediaDevices,
    alwaysOnWakeWord: false,
    backgroundAudioCapture: false,
    screenOffListening: false,
    pushNotifications: hasPush,
    offlineStaticShell: isBrowser && "serviceWorker" in navigator,
  };
}

