import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { getDbConfig } from "@/lib/env";
import * as schema from "./schema";
import { DEFAULT_SETTINGS, DEFAULT_TOPICS } from "./defaults";

export type Db = BetterSQLite3Database<typeof schema>;

type DbHolder = { db: Db; sqlite: Database.Database };

// Survive Next.js dev hot reloads without opening a new connection each time.
const globalForDb = globalThis as unknown as { __microlearnDb?: DbHolder };

/**
 * Returns the shared Drizzle instance. On first call per process it opens the
 * SQLite file (WAL mode), runs pending migrations and inserts default rows.
 */
export function getDb(): Db {
  if (!globalForDb.__microlearnDb) {
    globalForDb.__microlearnDb = open();
  }
  return globalForDb.__microlearnDb.db;
}

export function closeDb() {
  globalForDb.__microlearnDb?.sqlite.close();
  globalForDb.__microlearnDb = undefined;
}

function open(): DbHolder {
  const { databasePath, migrationsDir } = getDbConfig();
  fs.mkdirSync(path.dirname(path.resolve(databasePath)), { recursive: true });

  const sqlite = new Database(databasePath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("synchronous = NORMAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000"); // app + worker share the file

  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.resolve(migrationsDir) });
  ensureDefaults(db);
  return { db, sqlite };
}

function ensureDefaults(db: Db) {
  db.transaction((tx) => {
    const existing = tx.select({ id: schema.topics.id }).from(schema.topics).limit(1).all();
    if (existing.length === 0) {
      tx.insert(schema.topics)
        .values(DEFAULT_TOPICS.map((name) => ({ name, weight: 1, enabled: true })))
        .run();
    }
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      tx.insert(schema.settings).values({ key, value }).onConflictDoNothing().run();
    }
  });
}
