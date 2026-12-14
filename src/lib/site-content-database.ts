import { defaultSiteContent, siteContentSchema, type SiteContent } from "@/lib/site-content";
import type { D1Database } from "@/lib/d1-database";

type SiteContentRow = {
  content_json: string;
  updated_at: string;
};

function upgradeLegacyPoushDates(content: SiteContent): SiteContent | null {
  if (content.brand.dateEnglish !== "Poush 09–12") return null;

  return {
    ...content,
    brand: {
      ...content.brand,
      tagline: defaultSiteContent.brand.tagline,
      dateEnglish: defaultSiteContent.brand.dateEnglish,
      dateNepali: defaultSiteContent.brand.dateNepali,
    },
    events: content.events.map((event) =>
      event.key === "freefire" || event.key === "pubg" ? { ...event, fee: 800 } : event,
    ),
    schedule: content.schedule.slice(0, 2),
  };
}
export async function readSiteContent(database: D1Database) {
  let row = await database
    .prepare("SELECT content_json, updated_at FROM site_content WHERE id = ? LIMIT 1")
    .bind("site")
    .first<SiteContentRow>();

  if (!row) {
    await database
      .prepare("INSERT OR IGNORE INTO site_content (id, content_json, updated_at) VALUES (?, ?, ?)")
      .bind("site", JSON.stringify(defaultSiteContent), new Date().toISOString())
      .run();

    row = await database
      .prepare("SELECT content_json, updated_at FROM site_content WHERE id = ? LIMIT 1")
      .bind("site")
      .first<SiteContentRow>();
  }

  if (!row) throw new Error("The site content row could not be initialized.");

  let decoded: unknown;
  try {
    decoded = JSON.parse(row.content_json);
  } catch (error) {
    throw new Error("The saved site content is not valid JSON.", { cause: error });
  }

  const parsedContent = siteContentSchema.parse(decoded);
  const migratedContent = upgradeLegacyPoushDates(parsedContent);
  let updatedAt = row.updated_at;

  if (migratedContent) {
    updatedAt = new Date().toISOString();
    await database
      .prepare("UPDATE site_content SET content_json = ?, updated_at = ? WHERE id = ?")
      .bind(JSON.stringify(migratedContent), updatedAt, "site")
      .run();
  }

  return { content: migratedContent ?? parsedContent, updatedAt };
}

export async function writeSiteContent(database: D1Database, input: unknown) {
  const content = siteContentSchema.parse(input);
  const updatedAt = new Date().toISOString();
  await database
    .prepare(
      "INSERT INTO site_content (id, content_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET content_json = excluded.content_json, updated_at = excluded.updated_at",
    )
    .bind("site", JSON.stringify(content), updatedAt)
    .run();

  return { content, updatedAt };
}
