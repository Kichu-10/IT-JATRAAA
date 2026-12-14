import { z } from "zod";

import { eventProtocol, eventRules, events, schedule } from "@/lib/event-data";
import { eventKeys, eventOptionKeys } from "@/lib/registration-schema";

const text = (max: number) => z.string().trim().min(1).max(max);

const imageUrl = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => {
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "Use a site-relative path or an HTTPS image URL.");

const optionalImageUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (!value) return true;
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "Use a site-relative path or an HTTPS image URL.");

const eventCoordinatorSchema = z
  .object({
    name: text(100),
    photoUrl: optionalImageUrl.default(""),
  })
  .strict();

const eventCoordinatorsSchema = z.preprocess(
  (value) =>
    Array.isArray(value)
      ? value.map((coordinator) =>
          typeof coordinator === "string" ? { name: coordinator, photoUrl: "" } : coordinator,
        )
      : value,
  z.array(eventCoordinatorSchema).min(1).max(10),
);

function legacyOklchToHex(value: string) {
  const match = value.match(
    /^oklch\(\s*([+-]?(?:\d+\.?\d*|\.\d+))(%?)\s+([+-]?(?:\d+\.?\d*|\.\d+))(%?)\s+([+-]?(?:\d+\.?\d*|\.\d+))(?:deg)?\s*\)$/i,
  );
  if (!match) return null;

  const lightnessValue = Number(match[1]);
  const chromaValue = Number(match[3]);
  const lightness = match[2] ? lightnessValue / 100 : lightnessValue;
  const chroma = match[4] ? chromaValue * 0.004 : chromaValue;
  const hue = (Number(match[5]) * Math.PI) / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const channels = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const hex = channels
    .map((channel) => {
      const clipped = Math.min(1, Math.max(0, channel));
      const srgb = clipped <= 0.0031308 ? clipped * 12.92 : 1.055 * clipped ** (1 / 2.4) - 0.055;
      return Math.round(srgb * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("");
  return `#${hex}`.toUpperCase();
}

const color = z.string().transform((value, ctx) => {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toUpperCase();
  const converted = legacyOklchToHex(value);
  if (converted) return converted;
  ctx.addIssue({ code: "custom", message: "Choose a six-digit hex color." });
  return z.NEVER;
});

const ruleSectionSchema = z
  .object({
    title: text(120),
    rules: z.array(text(2000)).min(1).max(40),
  })
  .strict();

const eventSchema = z
  .object({
    key: z.enum(eventKeys),
    title: text(100),
    tagline: text(160),
    description: text(1000),
    image: imageUrl,
    number: text(8),
    fee: z.number().int().min(0).max(1000000),
    highlights: z.array(text(300)).max(12),
    options: z
      .array(
        z
          .object({
            value: z.enum(eventOptionKeys),
            label: text(100),
            description: text(500),
            fee: z.number().int().min(0).max(1000000).optional(),
          })
          .strict(),
      )
      .max(8)
      .optional(),
    matchMaps: z.array(text(80)).max(20).optional(),
  })
  .strict()
  .superRefine((event, ctx) => {
    const requiredOptions: (typeof eventOptionKeys)[number][] =
      event.key === "freefire"
        ? ["freefire_br", "freefire_cs"]
        : event.key === "robotics"
          ? ["robo_battle"]
          : [];
    const optionValues = event.options?.map((option) => option.value) ?? [];
    if (requiredOptions.some((value) => !optionValues.includes(value))) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Keep all required event categories.",
      });
    }
  });

export const siteContentSchema = z
  .object({
    brand: z
      .object({
        title: text(100),
        year: text(12),
        tagline: text(180),
        dateEnglish: text(80),
        dateNepali: text(80),
        logoUrl: imageUrl,
        posterUrl: imageUrl,
        contactEmail: z.string().trim().email().max(255),
        instagramUrl: z
          .string()
          .url()
          .refine((value) => value.startsWith("https://")),
        instagramHandle: text(80),
      })
      .strict(),
    organizers: z
      .object({
        president: text(100),
        presidentPhotoUrl: imageUrl.default("/organizers/president-krichan-adhikari.jpg"),
        vicePresident: text(100),
        vicePresidentPhotoUrl: imageUrl.default("/organizers/vice-president-sameer-chettri.jpg"),
        eventCoordinators: eventCoordinatorsSchema,
        treasurer: text(100),
        treasurerPhotoUrl: optionalImageUrl.default(""),
        volunteerHead: text(100),
        volunteerHeadPhotoUrl: optionalImageUrl.default(""),
      })
      .strict()
      .default({
        president: "Krichan Adhikari",
        presidentPhotoUrl: "/organizers/president-krichan-adhikari.jpg",
        vicePresident: "Sameer Chettri",
        vicePresidentPhotoUrl: "/organizers/vice-president-sameer-chettri.jpg",
        eventCoordinators: [
          { name: "Aaryan Gautam", photoUrl: "/organizers/event-coordinator-aaryan-gautam.jpg" },
          { name: "Samir Sapkota", photoUrl: "/organizers/event-coordinator-samir-sapkota.jpg" },
          { name: "Sujit Kunwar", photoUrl: "/organizers/event-coordinator-sujit-kunwar.jpg" },
          { name: "Binaya Khatiwoda", photoUrl: "/organizers/event-coordinator-binaya.jpg" },
          { name: "Sambidhan Rijal", photoUrl: "/organizers/event-coordinator-sambidhan.jpg" },
          { name: "Sajan Sapkota", photoUrl: "/organizers/event-coordinator-sajan-sapkota.jpg" },
        ],
        treasurer: "Royam Nagila",
        treasurerPhotoUrl: "/organizers/treasurer-royam-nagila.jpg",
        volunteerHead: "Rohit Thapa",
        volunteerHeadPhotoUrl: "/organizers/volunteer-head-rohit-thapa.jpg",
      }),
    payment: z
      .object({
        qrImageUrl: optionalImageUrl,
        recipientOneQrUrl: optionalImageUrl.default(""),
        recipientOneName: z.string().trim().max(100),
        recipientOnePhone: z.string().trim().max(30),
        recipientTwoQrUrl: optionalImageUrl.default(""),
        recipientTwoName: z.string().trim().max(100),
        recipientTwoPhone: z.string().trim().max(30),
        instructions: text(500),
      })
      .strict()
      .default({
        qrImageUrl: "",
        recipientOneQrUrl: "",
        recipientOneName: "",
        recipientOnePhone: "",
        recipientTwoQrUrl: "",
        recipientTwoName: "",
        recipientTwoPhone: "",
        instructions:
          "Scan the eSewa QR or pay to either listed number, then enter your transaction reference and upload the payment screenshot.",
      }),
    theme: z
      .object({
        primary: color,
        primaryForeground: color.default("#071A30"),
        background: color,
        foreground: color,
        paper: color,
        paperForeground: color,
        navyDeep: color,
        secondary: color.default("#15B8C4"),
        secondaryForeground: color.default("#06263B"),
      })
      .strict(),
    events: z
      .array(eventSchema)
      .length(eventKeys.length)
      .superRefine((items, ctx) => {
        const keys = new Set(items.map((item) => item.key));
        if (keys.size !== eventKeys.length || eventKeys.some((key) => !keys.has(key))) {
          ctx.addIssue({ code: "custom", message: "Include each event exactly once." });
        }
      }),
    rules: z
      .object({
        hackathon: z.array(ruleSectionSchema).max(20).optional(),
        freefire: z.array(ruleSectionSchema).max(20).optional(),
        pubg: z.array(ruleSectionSchema).max(20).optional(),
        efootball: z.array(ruleSectionSchema).max(20).optional(),
        robotics: z.array(ruleSectionSchema).max(20).optional(),
      })
      .strict(),
    protocol: z.array(text(1000)).min(1).max(50),
    schedule: z
      .array(
        z
          .object({
            day: text(80),
            nepali: text(80),
            event: text(120),
            detail: text(1000),
          })
          .strict(),
      )
      .min(1)
      .max(20),
  })
  .strict();

export type SiteContent = z.infer<typeof siteContentSchema>;

export const defaultSiteContent: SiteContent = siteContentSchema.parse({
  brand: {
    title: "IT JATRAA",
    year: "2083",
    tagline: "5 arenas. 2 days. 1 epic showdown.",
    dateEnglish: "Poush 09–10",
    dateNepali: "पौष ०९–१०",
    logoUrl: "/it-jatraa-logo-clean.png",
    posterUrl: "/it-jatraa-reference-poster.jpg",
    contactEmail: "itcluboforbit2063@gmail.com",
    instagramUrl: "https://instagram.com/itclubof_orbit",
    instagramHandle: "@itclubof_orbit",
  },
  organizers: {
    president: "Krichan Adhikari",
    presidentPhotoUrl: "/organizers/president-krichan-adhikari.jpg",
    vicePresident: "Sameer Chettri",
    vicePresidentPhotoUrl: "/organizers/vice-president-sameer-chettri.jpg",
    eventCoordinators: [
      { name: "Aaryan Gautam", photoUrl: "/organizers/event-coordinator-aaryan-gautam.jpg" },
      { name: "Samir Sapkota", photoUrl: "/organizers/event-coordinator-samir-sapkota.jpg" },
      { name: "Sujit Kunwar", photoUrl: "/organizers/event-coordinator-sujit-kunwar.jpg" },
      { name: "Binaya Khatiwoda", photoUrl: "/organizers/event-coordinator-binaya.jpg" },
      { name: "Sambidhan Rijal", photoUrl: "/organizers/event-coordinator-sambidhan.jpg" },
      { name: "Sajan Sapkota", photoUrl: "/organizers/event-coordinator-sajan-sapkota.jpg" },
    ],
    treasurer: "Royam Nagila",
    treasurerPhotoUrl: "/organizers/treasurer-royam-nagila.jpg",
    volunteerHead: "Rohit Thapa",
    volunteerHeadPhotoUrl: "/organizers/volunteer-head-rohit-thapa.jpg",
  },
  payment: {
    qrImageUrl: "",
    recipientOneQrUrl: "/payments/esewa-rameshwor-nagila.jpg",
    recipientOneName: "Rameshwor Nagila",
    recipientOnePhone: "9703907559",
    recipientTwoQrUrl: "/payments/esewa-krichan-adhikari.jpg",
    recipientTwoName: "Krichan Adhikari",
    recipientTwoPhone: "9744258153",
    instructions:
      "Scan either eSewa QR or pay to the matching number, then enter your transaction reference and upload the payment screenshot.",
  },
  theme: {
    primary: "#FF6B00",
    primaryForeground: "#071A30",
    background: "#F6F8FC",
    foreground: "#10233D",
    paper: "#FFFFFF",
    paperForeground: "#10233D",
    navyDeep: "#07172E",
    secondary: "#15B8C4",
    secondaryForeground: "#06263B",
  },
  events,
  rules: eventRules,
  protocol: eventProtocol,
  schedule,
});

export function getSiteEvent(content: SiteContent, key: SiteContent["events"][number]["key"]) {
  const event = content.events.find((item) => item.key === key);
  if (!event) throw new Error(`Site content is missing the ${key} event.`);
  return event;
}

export function getSiteEventFee(
  content: SiteContent,
  key: SiteContent["events"][number]["key"],
  option?: string | null,
) {
  const event = getSiteEvent(content, key);
  return event.options?.find((item) => item.value === option)?.fee ?? event.fee;
}
