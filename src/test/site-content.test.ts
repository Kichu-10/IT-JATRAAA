import { describe, expect, it } from "vitest";

import { defaultSiteContent, siteContentSchema } from "@/lib/site-content";
import type { D1Database, D1Statement, D1Value } from "@/lib/d1-database";
import { readSiteContent, writeSiteContent } from "@/lib/site-content-database";

class MemorySiteContentDatabase implements D1Database {
  row: { content_json: string; updated_at: string } | null = null;

  prepare(query: string): D1Statement {
    let values: D1Value[] = [];
    const statement: D1Statement = {
      bind: (...boundValues) => {
        values = boundValues;
        return statement;
      },
      first: async <T>() => this.row as T | null,
      all: async <T>() => ({ results: [] as T[] }),
      run: async () => {
        if (query.startsWith("INSERT OR IGNORE") && !this.row) {
          this.row = {
            content_json: String(values[1]),
            updated_at: String(values[2]),
          };
        } else if (query.startsWith("INSERT INTO")) {
          this.row = {
            content_json: String(values[1]),
            updated_at: String(values[2]),
          };
        } else if (query.startsWith("UPDATE site_content")) {
          this.row = {
            content_json: String(values[0]),
            updated_at: String(values[1]),
          };
        }
        return {};
      },
    };
    return statement;
  }
}

describe("site content storage", () => {
  it("defaults the event to Poush 09–10 with Rs. 800 esports fees", () => {
    expect(defaultSiteContent.brand.dateEnglish).toBe("Poush 09–10");
    expect(defaultSiteContent.brand.dateNepali).toBe("पौष ०९–१०");
    expect(defaultSiteContent.schedule.map(({ day }) => day)).toEqual(["POUSH 09", "POUSH 10"]);
    expect(
      defaultSiteContent.events
        .filter((event) => event.key === "freefire" || event.key === "pubg")
        .map(({ fee }) => fee),
    ).toEqual([800, 800]);
  });

  it("migrates previously saved four-day dates and esports fees", async () => {
    const database = new MemorySiteContentDatabase();
    const legacyContent = structuredClone(defaultSiteContent);
    legacyContent.brand.tagline = "5 arenas. 4 days. 1 epic showdown.";
    legacyContent.brand.dateEnglish = "Poush 09–12";
    legacyContent.brand.dateNepali = "पौष ०९–१२";
    legacyContent.schedule.push(
      {
        day: "POUSH 11",
        nepali: "पौष ११",
        event: "EVENT LINEUP",
        detail: "Sessions and timings to be announced.",
      },
      {
        day: "POUSH 12",
        nepali: "पौष १२",
        event: "FINALS & CLOSING",
        detail: "Final sessions and closing details to be announced.",
      },
    );
    legacyContent.events.find((event) => event.key === "freefire")!.fee = 1000;
    legacyContent.events.find((event) => event.key === "pubg")!.fee = 1000;
    database.row = {
      content_json: JSON.stringify(legacyContent),
      updated_at: "2026-12-10T00:00:00.000Z",
    };

    const migrated = await readSiteContent(database);
    expect(migrated.content.brand.dateEnglish).toBe("Poush 09–10");
    expect(migrated.content.brand.dateNepali).toBe("पौष ०९–१०");
    expect(migrated.content.schedule.map(({ day }) => day)).toEqual(["POUSH 09", "POUSH 10"]);
    expect(
      migrated.content.events
        .filter((event) => event.key === "freefire" || event.key === "pubg")
        .map(({ fee }) => fee),
    ).toEqual([800, 800]);
    expect(JSON.parse(database.row!.content_json).brand.dateEnglish).toBe("Poush 09–10");
    expect(database.row!.updated_at).toBe(migrated.updatedAt);
  });

  it("initializes defaults once and persists validated edits", async () => {
    const database = new MemorySiteContentDatabase();
    const initial = await readSiteContent(database);
    expect(initial.content.brand.title).toBe(defaultSiteContent.brand.title);

    const changed = {
      ...initial.content,
      brand: { ...initial.content.brand, title: "Orbit Jatra" },
    };
    await writeSiteContent(database, changed);

    const reloaded = await readSiteContent(database);
    expect(reloaded.content.brand.title).toBe("Orbit Jatra");
  });

  it("adds required ID-card and individual E-Football information to previously saved content", async () => {
    const database = new MemorySiteContentDatabase();
    const legacyContent = structuredClone(defaultSiteContent);
    legacyContent.protocol = legacyContent.protocol.filter(
      (rule) => !/Identity Card|registration verification/i.test(rule),
    );
    legacyContent.protocol = legacyContent.protocol.map((rule) =>
      rule.startsWith("Only registered participants may compete;")
        ? "Only registered participants may compete; ask organizers before making any roster changes."
        : rule,
    );
    const efootball = legacyContent.events.find((event) => event.key === "efootball")!;
    efootball.description = "Face an opponent in a head-to-head eFootball match.";
    efootball.highlights = efootball.highlights.filter(
      (highlight) => highlight !== "Individual registration only",
    );
    database.row = {
      content_json: JSON.stringify(legacyContent),
      updated_at: "2026-12-10T00:00:00.000Z",
    };

    const loaded = await readSiteContent(database);
    expect(loaded.content.protocol.join(" ")).toContain(
      "valid College/School Identity Card (ID Card)",
    );
    expect(loaded.content.protocol.join(" ")).toContain("denied entry or participation");
    expect(loaded.content.protocol.join(" ")).not.toContain("roster changes");
    const loadedEfootball = loaded.content.events.find((event) => event.key === "efootball");
    expect(loadedEfootball?.description).toContain("Individual participation only.");
    expect(loadedEfootball?.highlights).toContain("Individual registration only");
  });

  it("migrates official RoboBattle and Free Fire BR rules into previously saved content", async () => {
    const database = new MemorySiteContentDatabase();
    const legacyContent = structuredClone(defaultSiteContent);
    legacyContent.rules.freefire = legacyContent.rules.freefire?.filter(
      (section) => !section.title.startsWith("Free Fire BR ·"),
    );
    legacyContent.rules.robotics = [
      {
        title: "Robo Battle · build & safety",
        rules: ["Legacy build rules."],
      },
      {
        title: "Robo Battle · weapons & matches",
        rules: ["Legacy match rules."],
      },
      ...(legacyContent.rules.robotics?.filter((section) =>
        section.title.startsWith("Robo Race ·"),
      ) ?? []),
      { title: "Robo Race · legacy", rules: ["Remove this legacy rule."] },
    ];
    const rawLegacyContent = JSON.parse(JSON.stringify(legacyContent)) as {
      events: Array<{
        key: string;
        options?: Array<{ value: string; label: string; description: string }>;
      }>;
      rules: typeof legacyContent.rules;
    };
    rawLegacyContent.events
      .find((event) => event.key === "robotics")!
      .options!.push({
        value: "robo_race",
        label: "Robo Race",
        description: "Legacy category.",
      });
    database.row = {
      content_json: JSON.stringify(rawLegacyContent),
      updated_at: "2026-12-10T00:00:00.000Z",
    };

    const loaded = await readSiteContent(database);
    const freeFireRules = loaded.content.rules.freefire?.flatMap((section) => section.rules) ?? [];
    const roboticsRules = loaded.content.rules.robotics?.flatMap((section) => section.rules) ?? [];
    const savedContent = JSON.parse(database.row!.content_json) as typeof loaded.content;

    expect(freeFireRules.join(" ")).toContain("team logo");
    expect(freeFireRules.join(" ")).toContain("Binaya Khatiwoda");
    expect(roboticsRules.join(" ")).toContain("6.1 kg");
    expect(roboticsRules.join(" ")).toContain("emergency power-disconnection");
    expect(loaded.content.rules.robotics).toHaveLength(16);
    expect(savedContent.rules.robotics).toEqual(loaded.content.rules.robotics);
    expect(loaded.content.events.find((event) => event.key === "robotics")?.options).toEqual([
      {
        value: "robo_battle",
        label: "Robo Battle",
        description: "Build a safety-checked bot for a judged arena match.",
      },
    ]);
    expect(loaded.content.rules.robotics?.some((section) => section.title.startsWith("Robo Race ·"))).toBe(false);
    expect(database.row!.updated_at).toBe(loaded.updatedAt);
    expect(loaded.updatedAt).not.toBe("2026-12-10T00:00:00.000Z");
    const reloaded = await readSiteContent(database);
    expect(reloaded.updatedAt).toBe(loaded.updatedAt);
  });

  it("restores both Free Fire categories and appends the new coordinators to saved content", async () => {
    const database = new MemorySiteContentDatabase();
    const legacyContent = structuredClone(defaultSiteContent);
    const freeFire = legacyContent.events.find((event) => event.key === "freefire")!;
    freeFire.options = freeFire.options?.filter((option) => option.value === "freefire_br");
    freeFire.options![0]!.fee = 999;
    legacyContent.organizers.eventCoordinators = legacyContent.organizers.eventCoordinators.slice(
      0,
      3,
    );
    database.row = {
      content_json: JSON.stringify(legacyContent),
      updated_at: "2026-12-10T00:00:00.000Z",
    };

    const loaded = await readSiteContent(database);
    const migratedFreeFire = loaded.content.events.find((event) => event.key === "freefire")!;
    expect(migratedFreeFire.options?.map(({ value, fee }) => [value, fee])).toEqual([
      ["freefire_br", 800],
      ["freefire_cs", 500],
    ]);
    expect(loaded.content.organizers.eventCoordinators.slice(-3)).toEqual([
      { name: "Binaya Khatiwoda", photoUrl: "/organizers/event-coordinator-binaya.jpg" },
      { name: "Sambidhan Rijal", photoUrl: "/organizers/event-coordinator-sambidhan.jpg" },
      { name: "Sajan Sapkota", photoUrl: "/organizers/event-coordinator-sajan-sapkota.jpg" },
    ]);
    const reloaded = await readSiteContent(database);
    expect(reloaded.content.organizers.eventCoordinators).toHaveLength(6);
  });

  it("adds the supplied photos to existing coordinator profiles without duplicating them", async () => {
    const database = new MemorySiteContentDatabase();
    const legacyContent = structuredClone(defaultSiteContent);
    legacyContent.organizers.eventCoordinators = [
      { name: "Sambidhan  rijal", photoUrl: "" },
      { name: "Binaya Khatiwoda", photoUrl: "" },
      { name: "Sajan Sapkota", photoUrl: "" },
      { name: "Sambidhan", photoUrl: "/organizers/old-sambidhan.jpg" },
    ];
    database.row = {
      content_json: JSON.stringify(legacyContent),
      updated_at: "2026-12-10T00:00:00.000Z",
    };

    const loaded = await readSiteContent(database);
    expect(loaded.content.organizers.eventCoordinators).toEqual([
      {
        name: "Sambidhan Rijal",
        photoUrl: "/organizers/event-coordinator-sambidhan.jpg",
      },
      {
        name: "Binaya Khatiwoda",
        photoUrl: "/organizers/event-coordinator-binaya.jpg",
      },
      {
        name: "Sajan Sapkota",
        photoUrl: "/organizers/event-coordinator-sajan-sapkota.jpg",
      },
    ]);
  });

  it("rejects unsafe image URLs and incomplete event sets", () => {
    const unsafeImage = structuredClone(defaultSiteContent);
    unsafeImage.brand.logoUrl = "javascript:alert(1)";
    expect(siteContentSchema.safeParse(unsafeImage).success).toBe(false);

    const duplicateEvents = structuredClone(defaultSiteContent);
    duplicateEvents.events[0] = { ...duplicateEvents.events[0]!, key: "freefire" };
    expect(siteContentSchema.safeParse(duplicateEvents).success).toBe(false);
  });

  it("converts previously saved OKLCH theme values to picker-compatible hex colors", async () => {
    const database = new MemorySiteContentDatabase();
    const legacyContent = structuredClone(defaultSiteContent);
    legacyContent.theme.primary = "oklch(0.735 0.183 49)";
    database.row = {
      content_json: JSON.stringify(legacyContent),
      updated_at: "2026-12-10T00:00:00.000Z",
    };

    const loaded = await readSiteContent(database);
    expect(loaded.content.theme.primary).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("adds the current secondary accent when loading older theme settings", () => {
    const oldTheme = Object.fromEntries(
      Object.entries(defaultSiteContent.theme).filter(
        ([key]) => key !== "secondary" && key !== "secondaryForeground",
      ),
    );
    const parsed = siteContentSchema.parse({ ...defaultSiteContent, theme: oldTheme });
    expect(parsed.theme.primaryForeground).toBe("#071A30");
    expect(parsed.theme.secondary).toBe("#15B8C4");
    expect(parsed.theme.secondaryForeground).toBe("#06263B");
  });

  it("adds eSewa defaults when loading older site content", () => {
    const oldContent = { ...defaultSiteContent } as Partial<typeof defaultSiteContent>;
    delete oldContent.payment;
    delete oldContent.organizers;
    const parsed = siteContentSchema.parse(oldContent);
    expect(parsed.payment.qrImageUrl).toBe("");
    expect(parsed.payment.recipientOnePhone).toBe("");
    expect(parsed.payment.instructions).toContain("eSewa QR");
    expect(parsed.organizers.president).toBe("Krichan Adhikari");
    expect(parsed.organizers.eventCoordinators.map(({ name }) => name)).toEqual([
      "Aaryan Gautam",
      "Samir Sapkota",
      "Sujit Kunwar",
      "Binaya Khatiwoda",
      "Sambidhan Rijal",
      "Sajan Sapkota",
    ]);
    expect(parsed.organizers.presidentPhotoUrl).toBe("/organizers/president-krichan-adhikari.jpg");
    expect(parsed.organizers.eventCoordinators[0]?.photoUrl).toBe(
      "/organizers/event-coordinator-aaryan-gautam.jpg",
    );
    expect(parsed.organizers.eventCoordinators[1]?.photoUrl).toBe(
      "/organizers/event-coordinator-samir-sapkota.jpg",
    );
    expect(parsed.organizers.treasurerPhotoUrl).toBe("/organizers/treasurer-royam-nagila.jpg");
    expect(parsed.organizers.volunteerHeadPhotoUrl).toBe(
      "/organizers/volunteer-head-rohit-thapa.jpg",
    );
  });

  it("adds the president photo URL when loading older organizer settings", () => {
    const parsed = siteContentSchema.parse({
      ...defaultSiteContent,
      organizers: {
        president: "Krichan Adhikari",
        vicePresident: "Sameer Chettri",
        eventCoordinators: ["Aaryan Gautam"],
        treasurer: "Royam Nagila",
        volunteerHead: "Rohit Thapa",
      },
    });

    expect(parsed.organizers.presidentPhotoUrl).toBe("/organizers/president-krichan-adhikari.jpg");
    expect(parsed.organizers.vicePresidentPhotoUrl).toBe(
      "/organizers/vice-president-sameer-chettri.jpg",
    );
    expect(parsed.organizers.eventCoordinators).toEqual([{ name: "Aaryan Gautam", photoUrl: "" }]);
    expect(parsed.organizers.treasurerPhotoUrl).toBe("");
    expect(parsed.organizers.volunteerHeadPhotoUrl).toBe("");
  });

  it("accepts older payment settings without per-recipient QR URLs", () => {
    const parsed = siteContentSchema.parse({
      ...defaultSiteContent,
      payment: {
        qrImageUrl: "",
        recipientOneName: "",
        recipientOnePhone: "",
        recipientTwoName: "",
        recipientTwoPhone: "",
        instructions: "Legacy payment instructions",
      },
    });

    expect(parsed.payment.recipientOneQrUrl).toBe("");
    expect(parsed.payment.recipientTwoQrUrl).toBe("");
  });

  it("surfaces corrupted database JSON instead of serving a fallback", async () => {
    const database = new MemorySiteContentDatabase();
    database.row = { content_json: "{broken", updated_at: "2026-12-10T00:00:00.000Z" };
    await expect(readSiteContent(database)).rejects.toThrow("not valid JSON");
  });
});
