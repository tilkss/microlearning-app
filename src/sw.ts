/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { defaultCache } from "@serwist/turbopack/worker";
import type { PrecacheEntry, SerwistGlobalConfig, SerwistPlugin } from "serwist";
import { CacheableResponsePlugin, CacheFirst, ExpirationPlugin, NetworkFirst, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

/** Never cache a response that ended up on /login (expired session), or any redirect. */
const noRedirects: SerwistPlugin = {
  cacheWillUpdate: async ({ response }) =>
    response.redirected || new URL(response.url).pathname.startsWith("/login") ? null : response,
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Today's feed is server-rendered into /today: network first, cached copy when offline.
    // Covers both the HTML document and the RSC payload used by client-side navigation.
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && (url.pathname === "/today" || url.pathname === "/review"),
      handler: new NetworkFirst({
        cacheName: "feed-pages",
        networkTimeoutSeconds: 4,
        plugins: [
          noRedirects,
          new CacheableResponsePlugin({ statuses: [200] }),
          new ExpirationPlugin({ maxEntries: 16, maxAgeSeconds: 7 * 24 * 60 * 60 }),
        ],
      }),
    },
    // Card images (Wikimedia, NASA): cache first, bounded.
    {
      matcher: ({ request, sameOrigin }) => !sameOrigin && request.destination === "image",
      handler: new CacheFirst({
        cacheName: "card-images",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxEntries: 150, maxAgeSeconds: 30 * 24 * 60 * 60, purgeOnQuotaError: true }),
        ],
      }),
    },
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      {
        url: "/~offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();
