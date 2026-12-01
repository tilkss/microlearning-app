import type { Topic } from "@/db/schema";
import { fetchJson } from "../http";
import type { Candidate, SourceAdapter } from "../types";

const API = "https://en.wikipedia.org/w/api.php";
const LICENCE = "Wikipedia · CC BY-SA 4.0";
const MAX_SOURCE_CHARS = 12_000;
const MIN_SOURCE_CHARS = 1_200;
/** Wikitext size (bytes) an article needs to be considered: favours substantial, notable pages. */
const MIN_ARTICLE_BYTES = 10_000;

/**
 * Seed categories per default topic (checked against en.wikipedia in 2026-12).
 * Direct members are often few, so `categoryTitles` also descends into random
 * subcategories. Topics not listed here fall back to full-text search.
 */
export const TOPIC_CATEGORIES: Record<string, string[]> = {
  Science: [
    "Physical phenomena",
    "Chemical elements",
    "Optics",
    "Thermodynamics",
    "Microbiology",
    "Geology",
    "Neuroscience",
    "Evolutionary biology concepts",
  ],
  History: [
    "Ancient Egypt",
    "Ancient Rome",
    "Ancient Greece",
    "Renaissance",
    "Industrial Revolution",
    "Cold War",
    "Mongol Empire",
    "Age of Discovery",
    "Inca Empire",
    "History of medicine",
    "Battles of the Napoleonic Wars",
  ],
  Space: [
    "Moons of Jupiter",
    "Nebulae",
    "Exoplanets",
    "Constellations",
    "Space probes",
    "Stars",
    "Black holes",
    "Comets",
    "Planets of the Solar System",
  ],
  Geography: [
    "Islands of the Pacific Ocean",
    "Deserts",
    "Volcanoes",
    "Mountains of the Alps",
    "Lakes of Europe",
    "Rivers of Europe",
  ],
  Technology: [
    "Cryptography",
    "Internet protocols",
    "Programming languages",
    "Inventions",
    "Bridges",
    "History of computing",
  ],
  Psychology: [
    "Cognitive biases",
    "Psychological effects",
    "Memory",
    "Emotion",
    "Social psychology",
    "Motivation",
    "Personality",
  ],
  "Money and economics": [
    "Economic bubbles",
    "Behavioral economics",
    "Economic theories",
    "Personal finance",
    "Inflation",
    "Coins",
    "Economic history",
  ],
  "Art and culture": [
    "Art movements",
    "Musical instruments",
    "Paintings in the Louvre",
    "Sculpture",
    "Musical forms",
    "Board games",
    "Cuisine",
  ],
  "Words and language": [
    "Etymology",
    "English words",
    "Writing systems",
    "Idioms",
    "Phonetics",
    "Language families",
  ],
  "Health and the body": [
    "Human anatomy",
    "Physiology",
    "Nutrition",
    "Sleep",
    "Vaccines",
    "Immune system",
    "Exercise physiology",
    "Senses",
  ],
};

const SKIP_TITLE = /^(List of|Lists of|Outline of|Index of|Glossary of|Timeline of|Bibliography of)\b|\(disambiguation\)/i;

const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = <T>(arr: T[]) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function articleUrl(title: string) {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
}

type CategoryMembers = {
  query?: { categorymembers: { title: string; ns: number }[] };
};

/** Article titles from a category, descending up to `depth` random subcategories. */
async function categoryTitles(category: string, depth = 2): Promise<string[]> {
  const url =
    `${API}?action=query&format=json&formatversion=2&list=categorymembers` +
    `&cmtitle=${encodeURIComponent("Category:" + category)}&cmtype=page|subcat&cmlimit=200`;
  const data = await fetchJson<CategoryMembers>(url);
  const members = data.query?.categorymembers ?? [];
  const pages = members.filter((m) => m.ns === 0).map((m) => m.title);
  const subcats = members.filter((m) => m.ns === 14).map((m) => m.title.replace(/^Category:/, ""));

  // Mix in a random subcategory half the time (always, if there are few direct pages).
  if (depth > 0 && subcats.length > 0 && (pages.length < 15 || Math.random() < 0.5)) {
    try {
      pages.push(...(await categoryTitles(pick(subcats), depth - 1)));
    } catch {
      /* a broken subcategory shouldn't sink the whole fetch */
    }
  }
  return pages;
}

async function searchTitles(query: string): Promise<string[]> {
  const offset = Math.floor(Math.random() * 200);
  const url =
    `${API}?action=query&format=json&formatversion=2&list=search&srnamespace=0&srlimit=50` +
    `&sroffset=${offset}&srsearch=${encodeURIComponent(query)}`;
  const data = await fetchJson<{ query?: { search: { title: string }[] } }>(url);
  return data.query?.search.map((s) => s.title) ?? [];
}

/** Today's "selected" on-this-day events → the main article of each event. */
async function onThisDayTitles(): Promise<string[]> {
  const now = new Date();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const data = await fetchJson<{ selected?: { pages: { title: string; type: string }[] }[] }>(
    `https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/selected/${mm}/${dd}`,
  );
  return (data.selected ?? [])
    .map((e) => e.pages.find((p) => p.type === "standard")?.title)
    .filter((t): t is string => !!t)
    .map((t) => t.replace(/_/g, " "));
}

/** Keeps only substantial articles, checked 50 titles per request via page size. */
async function substantialTitles(titles: string[], limit: number): Promise<string[]> {
  const keep: string[] = [];
  for (let i = 0; i < titles.length && keep.length < limit; i += 50) {
    const chunk = titles.slice(i, i + 50);
    const url =
      `${API}?action=query&format=json&formatversion=2&prop=info|pageprops&ppprop=disambiguation` +
      `&redirects=1&titles=${encodeURIComponent(chunk.join("|"))}`;
    const data = await fetchJson<{
      query?: { pages: { title: string; length?: number; missing?: boolean; pageprops?: object }[] };
    }>(url);
    for (const p of data.query?.pages ?? []) {
      if (!p.missing && !p.pageprops && (p.length ?? 0) >= MIN_ARTICLE_BYTES) keep.push(p.title);
    }
  }
  return keep;
}

type ArticleResponse = {
  query?: {
    pages: {
      title: string;
      missing?: boolean;
      extract?: string;
      fullurl?: string;
      pageprops?: Record<string, string>;
      thumbnail?: { source: string };
    }[];
  };
};

/** Cleans a plain-text extract: drops reference-ish trailing sections and caps length. */
function cleanExtract(text: string) {
  const cut = text.search(/\n(See also|References|Notes|Further reading|External links|Bibliography|Sources)\n/);
  let body = (cut > 0 ? text.slice(0, cut) : text).replace(/\n{3,}/g, "\n\n").trim();
  if (body.length > MAX_SOURCE_CHARS) {
    const end = body.lastIndexOf("\n", MAX_SOURCE_CHARS);
    body = body.slice(0, end > MAX_SOURCE_CHARS / 2 ? end : MAX_SOURCE_CHARS);
  }
  return body;
}

export async function fetchArticle(title: string): Promise<Candidate | null> {
  const url =
    `${API}?action=query&format=json&formatversion=2&redirects=1` +
    `&prop=extracts|pageprops|pageimages|info&explaintext=1&exsectionformat=plain` +
    `&piprop=thumbnail&pithumbsize=800&inprop=url&titles=${encodeURIComponent(title)}`;
  const data = await fetchJson<ArticleResponse>(url);
  const page = data.query?.pages[0];
  if (!page || page.missing || !page.extract) return null;
  if (page.pageprops && "disambiguation" in page.pageprops) return null;
  if (SKIP_TITLE.test(page.title)) return null;
  const text = cleanExtract(page.extract);
  if (text.length < MIN_SOURCE_CHARS) return null;
  return {
    source: "wikipedia",
    url: articleUrl(page.title),
    title: page.title,
    text,
    licence: LICENCE,
    imageUrl: page.thumbnail?.source,
  };
}

export const wikipediaAdapter: SourceAdapter = {
  id: "wikipedia",
  supports: () => true,

  async fetchCandidates(topic: Topic, n: number, exclude: Set<string>) {
    const categories = TOPIC_CATEGORIES[topic.name];
    const titleSets: Promise<string[]>[] = [];
    if (categories) {
      for (const c of shuffle(categories).slice(0, 2)) titleSets.push(categoryTitles(c));
    } else {
      titleSets.push(searchTitles(topic.name));
    }
    if (topic.name === "History") titleSets.push(onThisDayTitles());

    const settled = await Promise.allSettled(titleSets);
    const titles = shuffle(
      [...new Set(settled.flatMap((r) => (r.status === "fulfilled" ? r.value : [])))].filter(
        (t) => !SKIP_TITLE.test(t) && !exclude.has(articleUrl(t)),
      ),
    );
    // Cheap size check first, so we only download full text for substantial articles.
    const shortlist = await substantialTitles(titles, n * 3);

    const out: Candidate[] = [];
    for (const title of shortlist) {
      if (out.length >= n) break;
      try {
        const c = await fetchArticle(title);
        if (c && !exclude.has(c.url)) out.push(c);
      } catch {
        /* skip this article */
      }
    }
    return out;
  },
};
