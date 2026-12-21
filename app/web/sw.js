/**
 * Lets the game start without a network. Everything is asked from the server
 * first, so a new version shows at once; the copy is used only when that fails.
 */
const STORE = 'kamionka-1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith('kamionka-') && name !== STORE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

async function fresh(request) {
  const store = await caches.open(STORE);
  try {
    const answer = await fetch(request);
    if (answer.status === 200) await store.put(request, answer.clone());
    return answer;
  } catch (error) {
    const copy = await store.match(request, { ignoreSearch: true }) ?? (request.mode === 'navigate' ? await store.match('./') : undefined);
    if (copy) return copy;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const isOurs = new URL(request.url).origin === self.location.origin;
  if (isOurs && request.method === 'GET' && !request.headers.has('range')) event.respondWith(fresh(request));
});
