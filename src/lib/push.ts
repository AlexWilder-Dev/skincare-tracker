'use client';

/**
 * Web push, client side.
 *
 * iOS is the constraining platform here and it has three hard rules:
 *   1. Web push is only delivered to a PWA that has been installed to the
 *      home screen. In Safari proper the APIs may exist but nothing arrives.
 *   2. Notification.requestPermission() must be called synchronously from a
 *      real user gesture. Called on load, iOS rejects it silently — no prompt,
 *      no error, and the permission is left stuck at "default".
 *   3. There is one service worker. Registering a second one for push would
 *      evict the one doing offline caching.
 *
 * Every function here is written to fail soft: if push is unavailable the app
 * keeps working, it just does not remind you.
 */

export type PushSupport =
  | 'ready'            // installed + APIs present; safe to ask for permission
  | 'needs-install'    // iOS, but running in a browser tab rather than the PWA
  | 'unsupported'      // no service worker / push APIs at all
  | 'denied';          // user has actively blocked notifications

export interface PushStatus {
  support: PushSupport;
  permission: NotificationPermission | 'unavailable';
  isStandalone: boolean;
  isIOS: boolean;
  subscribed: boolean;
}

export function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  // iPadOS 13+ reports as Macintosh, distinguished by touch support.
  return /iPad|iPhone|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document);
}

/** Whether the app is running as an installed PWA rather than a browser tab. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  const displayMode =
    typeof window.matchMedia === 'function' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches);
  return Boolean(iosStandalone || displayMode);
}

function hasPushApis(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getPushStatus(): Promise<PushStatus> {
  const ios = isIOS();
  const standalone = isStandalone();

  if (!hasPushApis()) {
    return {
      support: ios && !standalone ? 'needs-install' : 'unsupported',
      permission: 'unavailable',
      isStandalone: standalone,
      isIOS: ios,
      subscribed: false,
    };
  }

  const permission = Notification.permission;

  // On iOS the APIs exist in Safari but never deliver unless installed.
  if (ios && !standalone) {
    return { support: 'needs-install', permission, isStandalone: false, isIOS: true, subscribed: false };
  }

  let subscribed = false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    subscribed = Boolean(sub);
  } catch {
    subscribed = false;
  }

  if (permission === 'denied') {
    return { support: 'denied', permission, isStandalone: standalone, isIOS: ios, subscribed };
  }

  return { support: 'ready', permission, isStandalone: standalone, isIOS: ios, subscribed };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export interface EnableResult {
  ok: boolean;
  reason?: 'unsupported' | 'needs-install' | 'denied' | 'no-key' | 'failed';
  message?: string;
}

/**
 * Ask for permission and register a push subscription.
 *
 * MUST be called directly from a user gesture handler (a button tap). Do not
 * call it on mount, on a timer, or after an await that yields to the event
 * loop before requestPermission runs — iOS will drop it.
 */
export async function enablePush(): Promise<EnableResult> {
  if (!hasPushApis()) {
    return { ok: false, reason: 'unsupported', message: 'This browser cannot receive push notifications.' };
  }
  if (isIOS() && !isStandalone()) {
    return {
      ok: false,
      reason: 'needs-install',
      message: 'Add the app to your home screen first — iOS only delivers notifications to installed apps.',
    };
  }

  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidKey) {
    return { ok: false, reason: 'no-key', message: 'Push is not configured on the server.' };
  }

  // Requested first, straight off the gesture.
  let permission: NotificationPermission;
  try {
    permission = await Notification.requestPermission();
  } catch {
    return { ok: false, reason: 'failed', message: 'Could not request notification permission.' };
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      reason: 'denied',
      message:
        permission === 'denied'
          ? 'Notifications are blocked. You can re-enable them in iOS Settings › Notifications.'
          : 'Notification permission was not granted.',
    };
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
      });
    }

    const res = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London',
        userAgent: navigator.userAgent.slice(0, 200),
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { ok: false, reason: 'failed', message: `Server rejected the subscription. ${text}`.trim() };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: 'failed',
      message: err instanceof Error ? err.message : 'Could not subscribe to notifications.',
    };
  }
}

export async function disablePush(): Promise<boolean> {
  if (!hasPushApis()) return false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return true;
    await fetch('/api/subscribe', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint }),
    }).catch(() => {});
    await sub.unsubscribe();
    return true;
  } catch {
    return false;
  }
}

/** Fire a local test notification through the service worker. */
export async function sendTestNotification(): Promise<boolean> {
  if (!hasPushApis() || Notification.permission !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification('Reminders are on', {
      body: 'This is what a reminder will look like.',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'skin-test',
    });
    return true;
  } catch {
    return false;
  }
}
