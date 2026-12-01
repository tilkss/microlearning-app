// Builds the service worker after `next build` and writes it to public/sw.js.
//
// @serwist/turbopack normally serves the worker from a route handler that
// bundles it with esbuild on first request. With cacheComponents that route
// isn't prerendered, and the slim production image has neither esbuild nor
// src/, so we run the same Serwist build here, at build time, instead.
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createSerwistRoute } from "@serwist/turbopack";

const OUT = "public/sw.js";
rmSync(OUT, { force: true }); // never precache a stale worker

const git = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" });
const revision = (git.status === 0 && git.stdout?.trim()) || crypto.randomUUID();

const { GET } = createSerwistRoute({
  swSrc: "src/sw.ts",
  additionalPrecacheEntries: [{ url: "/~offline", revision }],
  useNativeEsbuild: true,
  globIgnores: ["**/sw.js"],
});

const res = await GET(new Request("http://localhost/sw.js"), { params: Promise.resolve({ path: "sw.js" }) });
const body = await res.text();
if (!res.ok || !body.includes("__SW_MANIFEST") && !body.includes("precache")) {
  console.error("Service worker build looks wrong:", res.status, body.slice(0, 200));
  process.exit(1);
}
mkdirSync("public", { recursive: true });
writeFileSync(OUT, body);
console.log(`wrote ${OUT} (${(body.length / 1024).toFixed(1)} KiB)`);
