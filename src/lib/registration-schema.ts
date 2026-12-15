import { z } from "zod";

export const eventKeys = ["hackathon", "freefire", "pubg", "efootball", "robotics"] as const;
export type EventKey = (typeof eventKeys)[number];
export type AdminEventKey = EventKey | "esports" | "robo_battle";
export const eventOptionKeys = ["freefire_br", "freefire_cs", "robo_battle"] as const;

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));
const teamMemberSchema = z
  .object({
    fullName: optionalText(100),
    uid: optionalText(50),
  })
  .strict();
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
    grade: z
      .string()
      .pipe(z.enum(["Grade 9", "Grade 10", "Grade 11", "Grade 12"], "Select Grade 9 to Grade 12.")),
    address: z.string().trim().min(3, "Enter your address.").max(250),
    event: z.enum(eventKeys, "Select an event."),
    eventOption: z.enum(eventOptionKeys).nullish(),
    participationType: z.enum(["individual", "team"]),
    teamName: optionalText(100),
    teamSize: z.number().int().min(1).max(10, "Teams can have up to 10 members."),
    teamLeaderName: optionalText(100),
    teamLeaderEmail: optionalText(255),
    teamLeaderPhone: optionalText(20),
    teamLeaderUid: optionalText(50),
    teamMembers: z.array(teamMemberSchema).max(10).default([]),
    teamMemberNames: optionalText(1500),
    experience: optionalText(2000),
    motivation: optionalText(2000),
    paymentReference: z.string().trim().min(4, "Enter the eSewa transaction reference.").max(100),
    refundPolicyAccepted: z
      .boolean()
      .refine((accepted) => accepted, "Accept the Refund Policy to complete registration."),
  })
  .superRefine((data, ctx) => {
    if (
      data.event === "freefire" &&
      data.eventOption !== "freefire_br" &&
      data.eventOption !== "freefire_cs"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["eventOption"],
        message: "Choose BR — Battle Royale or CS — Clash Squad.",
      });
    }
    if (data.event === "robotics" && data.eventOption !== "robo_battle") {
      ctx.addIssue({
        code: "custom",
        path: ["eventOption"],
        message: "Choose Robo Battle.",
      });
    }
    if (data.event !== "freefire" && data.event !== "robotics" && data.eventOption) {
      ctx.addIssue({
        code: "custom",
        path: ["eventOption"],
        message: "This event does not have a category.",
      });
    }
    if (data.event === "efootball" && data.participationType !== "individual") {
      ctx.addIssue({
        code: "custom",
        path: ["participationType"],
        message: "E-Football registration is individual only.",
      });
      return;
    }
    const isRoboBattle = data.event === "robotics" && data.eventOption === "robo_battle";
    if (data.event !== "efootball" && !isRoboBattle && data.participationType === "individual") {
      ctx.addIssue({
        code: "custom",
        path: ["participationType"],
        message: "Team participation is required for this event.",
      });
      return;
    }
    if (data.participationType !== "team") return;
    if (!data.teamName?.trim()) {
      ctx.addIssue({ code: "custom", path: ["teamName"], message: "Enter your team name." });
    }

    if (data.event === "freefire" || data.event === "pubg") {
      if (data.teamSize < 4 || data.teamSize > 5) {
        ctx.addIssue({
          code: "custom",
          path: ["teamSize"],
          message:
            "Game teams need four required players and may include one optional fifth player.",
        });
      }
      if (!data.teamLeaderUid?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["teamLeaderUid"],
          message: "Enter the team leader's in-game UID.",
        });
      }
      data.teamMembers.slice(0, 3).forEach((member, index) => {
        if (!member.fullName?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["teamMembers", index, "fullName"],
            message: `Enter Player ${index + 2}'s full name.`,
          });
        }
        if (!member.uid?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["teamMembers", index, "uid"],
            message: `Enter Player ${index + 2}'s in-game UID.`,
          });
        }
      });
      const optionalPlayer = data.teamMembers[3];
      const hasOptionalPlayer = Boolean(
        optionalPlayer?.fullName?.trim() || optionalPlayer?.uid?.trim(),
      );
      if (hasOptionalPlayer && !optionalPlayer?.fullName?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["teamMembers", 3, "fullName"],
          message: "Enter Player 5's full name, or leave both Player 5 fields blank.",
        });
      }
      if (hasOptionalPlayer && !optionalPlayer?.uid?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["teamMembers", 3, "uid"],
          message: "Enter Player 5's UID, or leave both Player 5 fields blank.",
        });
      }
      if (data.teamSize !== (hasOptionalPlayer ? 5 : 4)) {
        ctx.addIssue({
          code: "custom",
          path: ["teamSize"],
          message: "Team size must match the four required players and optional Player 5.",
        });
      }
      return;
    }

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

export type RegistrationInput = z.input<typeof registrationSchema>;
export type RegistrationData = z.output<typeof registrationSchema>;

export function splitTeamMemberNames(value: string) {
  return value
    .split("\n")
    .map((name) => name.trim())
    .filter(Boolean)
    .slice(0, 9);
}

export const registrationStatuses = ["pending", "approved", "waitlisted", "rejected"] as const;
export type RegistrationStatus = (typeof registrationStatuses)[number];
export const paymentStatuses = ["submitted", "verified", "rejected"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];
