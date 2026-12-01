/**
 * Dev helper: deletes today's daily_feeds row so /today builds a fresh feed.
 * Cards shown today become "unseen" again. `npm run db:reset-today`
 */
import { eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/db";
import { dailyFeeds } from "../src/db/schema";
import { localDate } from "../src/lib/feed";
import { getTimezone } from "../src/lib/env";

const date = localDate(getTimezone());
const res = getDb().delete(dailyFeeds).where(eq(dailyFeeds.date, date)).run();
console.log(res.changes ? `Deleted feed for ${date}.` : `No feed for ${date}.`);
closeDb();
