import type { Topic } from "@/db/schema";

/** A piece of source material that a card can be generated from. */
export type Candidate = {
  source: string; // adapter id
  url: string; // canonical, human-readable page URL (dedupe key)
  title: string;
  text: string; // plain text handed to the model
  licence: string; // shown on the card, e.g. "Wikipedia · CC BY-SA 4.0"
  imageUrl?: string;
};

/** Pluggable source of candidates. Adapters must never throw for "no results". */
export interface SourceAdapter {
  id: string;
  /** Whether this adapter can supply material for the topic (by topic name). */
  supports(topic: Topic): boolean;
  /** Up to `n` candidates; may return fewer. `exclude` holds URLs already known. */
  fetchCandidates(topic: Topic, n: number, exclude: Set<string>): Promise<Candidate[]>;
}

export type Logger = (line: string) => void;
