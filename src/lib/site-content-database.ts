import { defaultSiteContent, siteContentSchema, type SiteContent } from "@/lib/site-content";
import type { D1Database } from "@/lib/d1-database";

type SiteContentRow = {
  content_json: string;
  updated_at: string;
};

function ensureRequiredEventOptions(content: SiteContent): SiteContent {
  const events = content.events.map((event) => {
    if (event.key !== "freefire" && event.key !== "robotics") return event;

    const defaults = defaultSiteContent.events.find((item) => item.key === event.key)!;
    const options = [...(event.options ?? [])];
    for (const defaultOption of defaults.options ?? []) {
      if (!options.some((option) => option.value === defaultOption.value)) {
        options.push(defaultOption);
      }
    }

    return { ...event, options };
  });

  return { ...content, events };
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
  const originalContentJson = JSON.stringify(decoded);

  if (decoded && typeof decoded === "object" && "events" in decoded) {
    const savedEvents = (decoded as { events?: unknown }).events;
    if (Array.isArray(savedEvents)) {
      for (const event of savedEvents) {
        if (event && typeof event === "object" && "key" in event && event.key === "freefire") {
          const defaultFreeFire = defaultSiteContent.events.find(
            (item) => item.key === "freefire",
          )!;
          const savedOptions =
            "options" in event && Array.isArray(event.options) ? event.options : [];
          const options = [...savedOptions];
          for (const defaultOption of defaultFreeFire.options ?? []) {
            if (
              !options.some(
                (option: unknown) =>
                  option &&
                  typeof option === "object" &&
                  "value" in option &&
                  option.value === defaultOption.value,
              )
            ) {
              options.push(defaultOption);
            }
          }
          Object.assign(event, { options });
        }
        if (event && typeof event === "object" && "key" in event && event.key === "robotics") {
          const currentRobotics = defaultSiteContent.events.find(
            (item) => item.key === "robotics",
          )!;
          const savedOptions =
            "options" in event && Array.isArray(event.options) ? event.options : [];
          const options = savedOptions.filter(
            (option: unknown) =>
              !(
                option &&
                typeof option === "object" &&
                "value" in option &&
                option.value === "robo_race"
              ),
          );
          if (
            !options.some(
              (option: unknown) =>
                option &&
                typeof option === "object" &&
                "value" in option &&
                option.value === "robo_battle",
            )
          ) {
            options.push(currentRobotics.options![0]!);
          }
          Object.assign(event, { options });
        }
      }
    }
  }

  const parsedContent = siteContentSchema.parse(decoded);
  const content = ensureRequiredEventOptions(parsedContent);
  let updatedAt = row.updated_at;

  if (JSON.stringify(content) !== originalContentJson) {
    updatedAt = new Date().toISOString();
    await database
      .prepare("UPDATE site_content SET content_json = ?, updated_at = ? WHERE id = ?")
      .bind(JSON.stringify(content), updatedAt, "site")
      .run();
  }

  return { content, updatedAt };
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
