import { defaultSiteContent, siteContentSchema, type SiteContent } from "@/lib/site-content";
import type { D1Database } from "@/lib/d1-database";

type SiteContentRow = {
  content_json: string;
  updated_at: string;
};

function upgradeLegacyPoushDates(content: SiteContent) {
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

function ensureCurrentEventRequirements(content: SiteContent): SiteContent {
  const requiredIdRules = defaultSiteContent.protocol.filter((rule) =>
    /Identity Card|registration verification/i.test(rule),
  );
  const protocol = content.protocol.map((rule) =>
    rule ===
    "Only registered participants may compete; ask organizers before making any roster changes."
      ? "Only registered participants may compete; any change to a registration must be approved by organizers."
      : rule,
  );
  if (!protocol.some((rule) => /valid College\/School Identity Card/i.test(rule))) {
    protocol.push(requiredIdRules[0]!);
  }
  if (
    !protocol.some((rule) => /registration verification/i.test(rule) && /denied entry/i.test(rule))
  ) {
    protocol.push(requiredIdRules[1]!);
  }

  const events = content.events.map((event) => {
    if (event.key === "efootball") {
      return {
        ...event,
        description: /individual/i.test(event.description)
          ? event.description
          : `${event.description} Individual participation only.`,
        highlights: event.highlights.some((highlight) =>
          /individual registration only/i.test(highlight),
        )
          ? event.highlights
          : [...event.highlights, "Individual registration only"],
      };
    }
    if (event.key === "freefire") {
      const currentFreeFire = defaultSiteContent.events.find((item) => item.key === "freefire")!;
      const highlights = event.highlights.filter(
        (highlight) => !/selected Free Fire mode/i.test(highlight),
      );
      const missingHighlights =
        currentFreeFire.highlights?.filter((highlight) => {
          if (/^BR — Battle Royale/i.test(highlight)) {
            return !highlights.some((item) => /\bBR\b|Battle Royale/i.test(item));
          }
          if (/^CS — Clash Squad/i.test(highlight)) {
            return !highlights.some((item) => /\bCS\b|Clash Squad/i.test(item));
          }
          return !highlights.includes(highlight);
        }) ?? [];
      return {
        ...event,
        description:
          /(?:\bBR\b|Battle Royale)/i.test(event.description) &&
          /(?:\bCS\b|Clash Squad)/i.test(event.description)
            ? event.description
            : currentFreeFire.description,
        highlights: [...highlights, ...missingHighlights],
        options: currentFreeFire.options?.map((defaultOption) => {
          const savedOption = event.options?.find((option) => option.value === defaultOption.value);
          return { ...defaultOption, ...savedOption, fee: defaultOption.fee };
        }),
        fee: currentFreeFire.fee,
      };
    }
    if (event.key === "robotics") {
      const currentRobotics = defaultSiteContent.events.find((item) => item.key === "robotics")!;
      const highlights = event.highlights.filter((highlight) => !/robo race/i.test(highlight));
      const currentBattleHighlights =
        currentRobotics.highlights?.filter((highlight) => /robo battle/i.test(highlight)) ?? [];
      return {
        ...event,
        description: /robo race/i.test(event.description)
          ? currentRobotics.description
          : event.description,
        highlights: highlights.some((highlight) => /robo battle/i.test(highlight))
          ? highlights
          : [...highlights, ...currentBattleHighlights],
        options: event.options,
      };
    }
    return event;
  });

  const freeFireRules = content.rules.freefire;
  const officialFreeFireRules =
    defaultSiteContent.rules.freefire?.filter((section) =>
      section.title.startsWith("Free Fire BR ·"),
    ) ?? [];
  const currentFreeFireRules = freeFireRules?.some((section) =>
    section.title.startsWith("Free Fire BR · 1. Team Requirements"),
  )
    ? freeFireRules
    : [...(freeFireRules ?? []), ...officialFreeFireRules];

  const existingRoboticsRules = (content.rules.robotics ?? []).filter(
    (section) => !section.title.startsWith("Robo Race ·"),
  );
  const officialRoboBattleRules =
    defaultSiteContent.rules.robotics?.filter((section) =>
      section.title.startsWith("RoboBattle 2083 ·"),
    ) ?? [];
  let roboticsRules = existingRoboticsRules;
  if (
    !existingRoboticsRules.some((section) =>
      section.title.startsWith("RoboBattle 2083 · Official Rules & Organizer"),
    )
  ) {
    const retainedRules = existingRoboticsRules.filter(
      (section) => !section.title.startsWith("Robo Battle ·"),
    );
    roboticsRules = [...retainedRules, ...officialRoboBattleRules];
  }

  const rules = {
    ...content.rules,
    freefire: currentFreeFireRules,
    robotics: roboticsRules,
  };

  const eventCoordinators = [...content.organizers.eventCoordinators];
  for (const coordinator of defaultSiteContent.organizers.eventCoordinators.slice(-2)) {
    const normalizeName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
    const coordinatorName = normalizeName(coordinator.name);
    const matchingIndices = eventCoordinators.flatMap((existing, index) => {
      const existingName = normalizeName(existing.name);
      return (
        existingName === coordinatorName ||
        (coordinatorName === "sambidhan rijal" && existingName.startsWith("sambidhan"))
      )
        ? [index]
        : [];
    });
    if (matchingIndices.length === 0) {
      eventCoordinators.push(coordinator);
    } else {
      const existingIndex =
        matchingIndices.find(
          (index) => normalizeName(eventCoordinators[index]!.name) === coordinatorName,
        ) ?? matchingIndices[0]!;
      eventCoordinators[existingIndex] = {
        ...eventCoordinators[existingIndex]!,
        name: coordinator.name,
        photoUrl: coordinator.photoUrl,
      };
      for (const duplicateIndex of matchingIndices.filter((index) => index !== existingIndex).reverse()) {
        eventCoordinators.splice(duplicateIndex, 1);
      }
    }
  }

  return {
    ...content,
    organizers: { ...content.organizers, eventCoordinators },
    events,
    protocol,
    rules,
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

  if (decoded && typeof decoded === "object" && "events" in decoded) {
    const savedEvents = (decoded as { events?: unknown }).events;
    if (Array.isArray(savedEvents)) {
      for (const event of savedEvents) {
        if (
          event &&
          typeof event === "object" &&
          "key" in event &&
          event.key === "freefire"
        ) {
          const defaultFreeFire = defaultSiteContent.events.find(
            (item) => item.key === "freefire",
          )!;
          const savedOptions =
            "options" in event && Array.isArray(event.options) ? event.options : [];
          const options = savedOptions.map((option: unknown) => {
            if (!option || typeof option !== "object" || !("value" in option)) return option;
            const defaultOption = defaultFreeFire.options?.find(
              (item) => item.value === option.value,
            );
            return defaultOption ? { ...option, fee: defaultOption.fee } : option;
          });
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
          Object.assign(event, { options, fee: defaultFreeFire.fee });
        }
        if (
          event &&
          typeof event === "object" &&
          "key" in event &&
          event.key === "robotics"
        ) {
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
  const migratedContent = upgradeLegacyPoushDates(parsedContent);
  const content = ensureCurrentEventRequirements(migratedContent ?? parsedContent);
  let updatedAt = row.updated_at;

  if (JSON.stringify(content) !== JSON.stringify(parsedContent)) {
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
