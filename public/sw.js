/* eslint-disable no-restricted-globals */
/**
 * One service worker for everything: offline caching, web push, and the local
 * reminder fallback. Registering a second worker for push would evict this
 * one, so all three concerns live here deliberately.
 */

const VERSION = 'v2';
const RUNTIME_CACHE = `skin-runtime-${VERSION}`;
const STATIC_CACHE = `skin-static-${VERSION}`;

const PRECACHE_URLS = ['/', '/manifest.json', '/icons/icon-192.png'];

// ── Install ────────────────────────────────────────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then(cache => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

// ── Activate ───────────────────────────────────────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    Promise.all([
      caches.keys().then(keys =>
        Promise.all(
          keys
            .filter(key => key !== RUNTIME_CACHE && key !== STATIC_CACHE)
            .map(key => caches.delete(key))
        )
      ),
      self.clients.claim(),
    ])
  );
});

// ── Fetch ──────────────────────────────────────────────────────────────────
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  if (
    request.method !== 'GET' ||
    !url.protocol.startsWith('http') ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // API responses must never be served from cache — a stale subscription or
  // push result is worse than no response at all.
  if (url.pathname.startsWith('/api/')) return;

  // Navigations: network first, falling back to the cached shell offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then(cache => cache.put(request, clone));
          return response;
        })
        .catch(() =>
          caches.match(request).then(cached => cached || caches.match('/'))
        )
    );
    return;
  }

  // Static assets: cache first.
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request)
        .then(response => {
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then(cache => cache.put(request, clone));
          return response;
        })
        .catch(() => {
          if (request.destination === 'image') return new Response('', { status: 200 });
          return new Response('Offline', { status: 503 });
        });
    })
  );
});

// ── Push ───────────────────────────────────────────────────────────────────
self.addEventListener('push', event => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'Skin', body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'Skin';
  const options = {
    body: data.body || '',
    icon: data.icon || '/icons/icon-192.png',
    badge: data.badge || '/icons/icon-192.png',
    tag: data.tag || 'skin-reminder',
    renotify: true,
    data: { url: data.url || '/', slot: data.slot || null },
    vibrate: [80, 40, 80],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// ── Notification click ─────────────────────────────────────────────────────
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        for (const client of clientList) {
          if ('focus' in client) {
            if ('navigate' in client && new URL(client.url).pathname !== target) {
              return client.navigate(target).then(c => c && c.focus());
            }
            return client.focus();
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(target);
        return undefined;
      })
  );
});

// ── Local reminder fallback ────────────────────────────────────────────────
/**
 * The page hands us the next 7 days of reminder times on each launch and we
 * arm a timer for each one.
 *
 * A service worker is terminated within seconds of going idle and these timers
 * die with it, so this reliably covers reminders falling due while the app is
 * in use and not much beyond. Server cron push is the path that works with the
 * phone in a pocket; this is the backup for when it does not reach.
 */
let reminderTimers = [];

function clearReminderTimers() {
  for (const id of reminderTimers) clearTimeout(id);
  reminderTimers = [];
}

self.addEventListener('message', event => {
  const data = event.data;

  if (data === 'SKIP_WAITING' || (data && data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
    return;
  }

  if (data && data.type === 'CLEAR_REMINDERS') {
    clearReminderTimers();
    return;
  }

  if (data && data.type === 'SCHEDULE_REMINDERS' && Array.isArray(data.occurrences)) {
    clearReminderTimers();
    const now = Date.now();
    // setTimeout saturates past ~24.8 days; our window is 7, but clamp anyway.
    const MAX_DELAY = 2_147_483_647;

    for (const occurrence of data.occurrences) {
      const delay = occurrence.at - now;
      if (delay <= 0 || delay > MAX_DELAY) continue;

      const id = setTimeout(() => {
        self.registration.showNotification(occurrence.title, {
          body: occurrence.body,
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-192.png',
          tag: `skin-${occurrence.slot}-${occurrence.dateKey}`,
          data: { url: '/', slot: occurrence.slot },
          vibrate: [80, 40, 80],
        });
      }, delay);

      reminderTimers.push(id);
    }
  }
});
