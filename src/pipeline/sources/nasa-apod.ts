import type { Topic } from "@/db/schema";
import { fetchJson } from "../http";
import type { Candidate, SourceAdapter } from "../types";

type Apod = {
  date: string;
  title: string;
  explanation: string;
  media_type: string;
  url?: string;
  thumbnail_url?: string;
  copyright?: string;
};

/**
 * As of 2026-12 the APOD API returns the same "NASA Science" placeholder for
 * every date (APOD moved to science.nasa.gov). Detect that so we skip it
 * instead of generating cards about a logo.
 */
function isPlaceholder(a: Apod) {
  return (
    a.title.trim() === "NASA Science" ||
    a.explanation.startsWith("Discover the cosmos! Each day a different image") ||
    (a.url ?? "").includes("nasa-logo")
  );
}

function pageUrl(date: string) {
  const [y, m, d] = date.split("-");
  return `https://apod.nasa.gov/apod/ap${y.slice(2)}${m}${d}.html`;
}

export const nasaApodAdapter: SourceAdapter = {
  id: "nasa-apod",
  supports: (topic: Topic) => topic.name === "Space",

  async fetchCandidates(_topic: Topic, n: number, exclude: Set<string>) {
    const key = process.env.NASA_API_KEY || "DEMO_KEY";
    const items = await fetchJson<Apod[]>(
      `https://api.nasa.gov/planetary/apod?api_key=${key}&count=${Math.min(n * 2, 20)}&thumbs=true`,
    );
    const out: Candidate[] = [];
    for (const a of items) {
      if (out.length >= n) break;
      if (isPlaceholder(a) || a.explanation.length < 300) continue;
      const url = pageUrl(a.date);
      if (exclude.has(url)) continue;
      const credit = a.copyright?.replace(/\s+/g, " ").trim();
      out.push({
        source: "nasa-apod",
        url,
        title: a.title,
        text: `${a.title} (Astronomy Picture of the Day, ${a.date})\n\n${a.explanation}`,
        licence: credit ? `APOD · image © ${credit}` : "NASA APOD · public domain",
        imageUrl: a.media_type === "image" ? a.url : a.thumbnail_url,
      });
    }
    return out;
  },
};
