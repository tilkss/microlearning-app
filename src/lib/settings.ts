import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { settings } from "@/db/schema";
import { DEFAULT_SETTINGS, type SettingKey } from "@/db/defaults";

type SettingValue<K extends SettingKey> = (typeof DEFAULT_SETTINGS)[K] extends number
  ? number
  : string;

export function getSetting<K extends SettingKey>(db: Db, key: K): SettingValue<K> {
  const row = db.select().from(settings).where(eq(settings.key, key)).get();
  return (row?.value ?? DEFAULT_SETTINGS[key]) as SettingValue<K>;
}

export function setSetting<K extends SettingKey>(db: Db, key: K, value: SettingValue<K>) {
  db.insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } })
    .run();
}
