/** Visual identity per default topic. Unknown topics fall back to neutral. */
const STYLES: Record<string, { emoji: string; className: string }> = {
  Science: { emoji: "🔬", className: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200" },
  History: { emoji: "🏛️", className: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200" },
  Space: { emoji: "🪐", className: "bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200" },
  Geography: { emoji: "🗺️", className: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" },
  Technology: { emoji: "⚙️", className: "bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-200" },
  Psychology: { emoji: "🧠", className: "bg-pink-100 text-pink-900 dark:bg-pink-950 dark:text-pink-200" },
  "Money and economics": { emoji: "💰", className: "bg-lime-100 text-lime-900 dark:bg-lime-950 dark:text-lime-200" },
  "Art and culture": { emoji: "🎨", className: "bg-fuchsia-100 text-fuchsia-900 dark:bg-fuchsia-950 dark:text-fuchsia-200" },
  "Words and language": { emoji: "📚", className: "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200" },
  "Health and the body": { emoji: "🫀", className: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200" },
};

export function topicStyle(name: string) {
  return STYLES[name] ?? { emoji: "✦", className: "bg-muted text-foreground" };
}
