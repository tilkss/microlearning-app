export const DEFAULT_TOPICS = [
  "Science",
  "History",
  "Space",
  "Geography",
  "Technology",
  "Psychology",
  "Money and economics",
  "Art and culture",
  "Words and language",
  "Health and the body",
] as const;

export const DEFAULT_SETTINGS = {
  cards_per_day: 5,
  /** ISO 639-1 code for generated card language (Phase 2 uses it). */
  language: "en",
  /** Max review questions mixed into a day's feed (Phase 3). */
  max_reviews_per_day: 10,
} as const;

export type SettingKey = keyof typeof DEFAULT_SETTINGS;
