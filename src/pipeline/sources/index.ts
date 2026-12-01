import type { SourceAdapter } from "../types";
import { nasaApodAdapter } from "./nasa-apod";
import { wikipediaAdapter } from "./wikipedia";

/** Order = preference. Topic-specific adapters first, Wikipedia as the general fallback. */
export const ADAPTERS: SourceAdapter[] = [nasaApodAdapter, wikipediaAdapter];
