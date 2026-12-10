import { z } from "zod";

export const eventKeys = ["hackathon", "freefire", "pubg", "efootball", "robotics"] as const;
export type EventKey = (typeof eventKeys)[number];
export type AdminEventKey = EventKey | "esports" | "robo_battle";
export const eventOptionKeys = ["freefire_br", "freefire_cs", "robo_battle", "robo_race"] as const;

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+0-9][0-9\s-]{6,19}$/, "Enter a valid phone number (7–20 digits or symbols).");

export const registrationSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(100),
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(255),
    phone: phoneSchema,
    school: z.string().trim().min(2, "Enter your school or college.").max(150),
    grade: z.string().trim().min(1, "Enter your grade or level.").max(80),
    address: z.string().trim().min(3, "Enter your address.").max(250),
    event: z.enum(eventKeys, "Select an event."),
    eventOption: z.enum(eventOptionKeys).nullish(),
    participationType: z.enum(["individual", "team"]),
    teamName: optionalText(100),
    teamSize: z.number().int().min(1).max(10, "Teams can have up to 10 members."),
    teamLeaderName: optionalText(100),
    teamLeaderEmail: optionalText(255),
    teamLeaderPhone: optionalText(20),
    teamMemberNames: optionalText(1500),
    experience: optionalText(2000),
    motivation: optionalText(2000),
    paymentReference: z.string().trim().min(4, "Enter the eSewa transaction reference.").max(100),
  })
  .superRefine((data, ctx) => {
    if (
      data.event === "freefire" &&
      !["freefire_br", "freefire_cs"].includes(data.eventOption ?? "")
    ) {
      ctx.addIssue({ code: "custom", path: ["eventOption"], message: "Choose BR or CS." });
    }
    if (
      data.event === "robotics" &&
      !["robo_battle", "robo_race"].includes(data.eventOption ?? "")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["eventOption"],
        message: "Choose Robo Battle or Robo Race.",
      });
    }
    if (data.event !== "freefire" && data.event !== "robotics" && data.eventOption) {
      ctx.addIssue({
        code: "custom",
        path: ["eventOption"],
        message: "This event does not have a category.",
      });
    }
    if (data.participationType !== "team") return;
    if (
      data.event === "freefire" &&
      data.eventOption === "freefire_br" &&
      (data.teamSize < 4 || data.teamSize > 5)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["teamSize"],
        message:
          "Free Fire BR teams need 4 active players and may include 1 registered substitute.",
      });
    }
    if (data.event === "pubg" && (data.teamSize < 4 || data.teamSize > 6)) {
      ctx.addIssue({
        code: "custom",
        path: ["teamSize"],
        message: "PUBG teams need 4 active players and may include up to 2 registered substitutes.",
      });
    }
    if (!data.teamName?.trim())
      ctx.addIssue({ code: "custom", path: ["teamName"], message: "Enter your team name." });
    if (data.teamSize < 2)
      ctx.addIssue({
        code: "custom",
        path: ["teamSize"],
        message: "A team must have at least 2 members.",
      });
    if (!data.teamLeaderName?.trim())
      ctx.addIssue({
        code: "custom",
        path: ["teamLeaderName"],
        message: "Enter the team leader's name.",
      });
    if (!data.teamLeaderEmail || !z.string().email().safeParse(data.teamLeaderEmail).success)
      ctx.addIssue({
        code: "custom",
        path: ["teamLeaderEmail"],
        message: "Enter a valid team leader email.",
      });
    if (!data.teamLeaderPhone || !phoneSchema.safeParse(data.teamLeaderPhone).success)
      ctx.addIssue({
        code: "custom",
        path: ["teamLeaderPhone"],
        message: "Enter a valid team leader phone number.",
      });
    const names = splitTeamMemberNames(data.teamMemberNames ?? "");
    if (names.length !== data.teamSize - 1)
      ctx.addIssue({
        code: "custom",
        path: ["teamMemberNames"],
        message: `List ${data.teamSize - 1} other team member${data.teamSize === 2 ? "" : "s"}, one per line.`,
      });
  });

export type RegistrationInput = z.infer<typeof registrationSchema>;

export function splitTeamMemberNames(value: string) {
  return value
    .split("\n")
    .map((name) => name.trim())
    .filter(Boolean)
    .slice(0, 9);
}

export const registrationStatuses = ["pending", "confirmed", "waitlisted", "rejected"] as const;
export type RegistrationStatus = (typeof registrationStatuses)[number];
export const paymentStatuses = ["submitted", "verified", "rejected"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];
