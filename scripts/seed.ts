/**
 * Seeds hand-written starter cards. Idempotent: cards whose source URL already
 * exists are skipped. Run with `npm run db:seed` (dev) or
 * `docker compose run --rm app node dist/seed.cjs` (production image).
 */
import { eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/db";
import { cards, questions, sourceItems, topics } from "../src/db/schema";
import { SEED_CARDS } from "./seed-data";

function main() {
  const db = getDb();
  const topicIds = new Map(db.select().from(topics).all().map((t) => [t.name, t.id]));

  let inserted = 0;
  let skipped = 0;

  db.transaction((tx) => {
    for (const c of SEED_CARDS) {
      const topicId = topicIds.get(c.topic);
      if (!topicId) throw new Error(`Unknown topic "${c.topic}" for card "${c.title}"`);

      const exists = tx.select({ id: sourceItems.id }).from(sourceItems).where(eq(sourceItems.url, c.sourceUrl)).get();
      if (exists) {
        skipped++;
        continue;
      }

      const source = tx
        .insert(sourceItems)
        .values({
          source: "seed",
          url: c.sourceUrl,
          title: c.title,
          rawText: c.body,
          topicId,
          usedAt: new Date(),
        })
        .returning({ id: sourceItems.id })
        .get();

      const card = tx
        .insert(cards)
        .values({
          sourceItemId: source.id,
          topicId,
          title: c.title,
          body: c.body,
          takeaway: c.takeaway,
          sourceUrl: c.sourceUrl,
          licence: c.licence,
          language: "en",
        })
        .returning({ id: cards.id })
        .get();

      tx.insert(questions)
        .values(
          c.questions.map((q) => ({
            cardId: card.id,
            prompt: q.prompt,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
          })),
        )
        .run();
      inserted++;
    }
  });

  console.log(`Seed complete: ${inserted} cards inserted, ${skipped} already present.`);
  closeDb();
}

main();
