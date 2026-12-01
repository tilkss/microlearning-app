/**
 * Polite fetch wrapper for source APIs:
 * - identifying User-Agent (Wikimedia requires one; set CONTACT_URL to add contact info)
 * - requests to the same host run one at a time with a minimum gap
 * - 429/503 honour Retry-After; network errors and 5xx retry with backoff
 */
const USER_AGENT = `DailySpark/0.1 (self-hosted personal learning app${
  process.env.CONTACT_URL ? `; ${process.env.CONTACT_URL}` : ""
})`;

const MIN_GAP_MS = 400;
const MAX_ATTEMPTS = 4;
const MAX_WAIT_MS = 60_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** One promise chain per host = a simple serial queue. */
const hostQueues = new Map<string, Promise<unknown>>();
const lastRequestAt = new Map<string, number>();

function enqueue<T>(host: string, fn: () => Promise<T>): Promise<T> {
  const prev = hostQueues.get(host) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(async () => {
    const wait = (lastRequestAt.get(host) ?? 0) + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return await fn();
    } finally {
      lastRequestAt.set(host, Date.now());
    }
  });
  hostQueues.set(host, next);
  return next;
}

function retryAfterMs(res: Response, attempt: number) {
  const header = Number(res.headers.get("retry-after"));
  const ms = Number.isFinite(header) && header > 0 ? header * 1000 : 2000 * 2 ** attempt;
  return Math.min(ms, MAX_WAIT_MS);
}

export async function fetchJson<T>(url: string, { timeoutMs = 15_000 } = {}): Promise<T> {
  const host = new URL(url).host;
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let waitMs = 1500 * 2 ** attempt;
    try {
      const res = await enqueue(host, () =>
        fetch(url, {
          headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
          signal: AbortSignal.timeout(timeoutMs),
        }),
      );
      if (res.ok) return (await res.json()) as T;
      lastError = new Error(`HTTP ${res.status} for ${redact(url)}`);
      if (res.status !== 429 && res.status < 500) break; // not retryable
      if (res.status === 429 || res.status === 503) waitMs = retryAfterMs(res, attempt);
    } catch (err) {
      lastError = err;
    }
    if (attempt < MAX_ATTEMPTS - 1) await sleep(waitMs);
  }
  throw lastError;
}

/** Hide API keys in logged URLs. */
export function redact(url: string) {
  return url.replace(/(api_key=)[^&]+/, "$1***");
}
