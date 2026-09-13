"use client";

/**
 * Browser Notifications API wrapper.
 *
 * All functions are SSR-safe (they no-op on the server). Permission is checked
 * defensively — some browsers (notably iOS Safari < 16.4 and older Firefox)
 * don't expose the `Notification` constructor at all.
 */

/** Returns `true` if the Notifications API is available in this browser. */
export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

/**
 * Returns the current permission state. When the API isn't available, this is
 * reported as `"denied"` so callers can treat unsupported browsers the same as
 * blocked ones.
 */
export function getNotificationPermission(): NotificationPermission {
  if (!notificationsSupported()) return "denied";
  return Notification.permission;
}

/**
 * Request permission to display desktop notifications. If the API is missing
 * or already in a terminal state, the current permission is returned without
 * prompting the user.
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!notificationsSupported()) return "denied";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/**
 * Display a desktop notification. No-ops when permission hasn't been granted
 * or the API is unavailable. Falls back silently — callers can also surface a
 * toast for important messages.
 */
export function showNotification(
  title: string,
  options?: NotificationOptions
): void {
  if (!notificationsSupported()) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(title, {
      icon: "/icon.svg",
      badge: "/icon.svg",
      ...options,
    });
  } catch {
    // Some browsers throw if the document isn't focused or the icon fails to
    // load — swallow so the calling code path never breaks.
  }
}

/**
 * Convenience helper for "stream almost finished" alerts triggered when
 * watch progress crosses a threshold.
 */
export function notifyAlmostFinished(title: string): void {
  showNotification("Almost finished!", {
    body: `${title} is 90% complete`,
    tag: "corsayer-almost-finished",
  });
}

/**
 * Fire a test notification from the Settings screen. Returns `true` if a
 * notification was actually shown.
 */
export function notifyTest(): boolean {
  if (!notificationsSupported() || Notification.permission !== "granted") {
    return false;
  }
  showNotification("Corsayer test notification", {
    body: "Desktop notifications are working. You'll see alerts here when streams are ready.",
    tag: "corsayer-test",
  });
  return true;
}
