import { z } from "zod";

import { eventKeys, type EventKey } from "@/lib/registration-schema";

export const comboPackageKeys = ["gaming", "tech", "all_in_one"] as const;
export type ComboPackageKey = (typeof comboPackageKeys)[number];
export const comboDiscountAmounts = [200, 300, 400, 500, 600, 700] as const;

export const comboPackageDefinitions = {
  gaming: {
    name: "Gaming Combo",
    events: ["freefire", "pubg", "efootball"],
    originalPrice: 2200,
  },
  tech: {
    name: "Tech Combo",
    events: ["robotics", "hackathon"],
    originalPrice: 4000,
  },
  all_in_one: {
    name: "All-in-One Combo",
    events: ["freefire", "pubg", "efootball", "robotics", "hackathon"],
    originalPrice: 6200,
  },
} as const satisfies Record<
  ComboPackageKey,
  { name: string; events: readonly EventKey[]; originalPrice: number }
>;

export const comboPriceSettingsSchema = z.object({
  gaming: z.object({
    enabled: z.boolean(),
    discountAmount: z.number().int().min(200).max(700).multipleOf(100),
  }),
  tech: z.object({
    enabled: z.boolean(),
    discountAmount: z.number().int().min(200).max(700).multipleOf(100),
  }),
  all_in_one: z.object({
    enabled: z.boolean(),
    discountAmount: z.number().int().min(200).max(700).multipleOf(100),
  }),
});

export type ComboPriceSettings = z.infer<typeof comboPriceSettingsSchema>;

export const defaultComboPriceSettings: ComboPriceSettings = {
  gaming: { enabled: true, discountAmount: 200 },
  tech: { enabled: true, discountAmount: 500 },
  all_in_one: { enabled: true, discountAmount: 400 },
};

export function getComboPricing(packageKey: ComboPackageKey, settings: ComboPriceSettings) {
  const definition = comboPackageDefinitions[packageKey];
  const discountedPrice = definition.originalPrice - settings[packageKey].discountAmount;
  return {
    ...definition,
    discountedPrice,
    savings: definition.originalPrice - discountedPrice,
  };
}

export const comboRegistrationSchema = z
  .object({
    packageKey: z.enum(comboPackageKeys),
    fullName: z.string().trim().min(2, "Enter your full name.").max(100),
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(255),
    phone: z
      .string()
      .trim()
      .regex(/^[+0-9][0-9\s-]{6,19}$/, "Enter a valid phone number."),
    school: z.string().trim().min(2, "Enter your school or college.").max(150),
    grade: z.enum(["Grade 9", "Grade 10", "Grade 11", "Grade 12"]),
    address: z.string().trim().min(3, "Enter your address.").max(250),
    freefireCategory: z.enum(["freefire_br", "freefire_cs"]).optional(),
    teamName: z.string().trim().max(100),
    teamSize: z.number().int().min(2).max(10),
    teamLeaderName: z.string().trim().max(100),
    teamLeaderEmail: z.string().trim().max(255),
    teamLeaderPhone: z.string().trim().max(20),
    teamLeaderFreefireUid: z.string().trim().max(50),
    teamLeaderPubgUid: z.string().trim().max(50),
    teamMembers: z
      .array(
        z.object({
          fullName: z.string().trim().max(100),
          freefireUid: z.string().trim().max(50),
          pubgUid: z.string().trim().max(50),
        }),
      )
      .max(4)
      .default([]),
    teamMemberNames: z.string().trim().max(1500),
    experience: z.string().trim().max(2000),
    motivation: z.string().trim().max(2000),
    paymentReference: z.string().trim().min(4, "Enter the eSewa transaction reference.").max(100),
    refundPolicyAccepted: z
      .boolean()
      .refine((accepted) => accepted, "Accept the Refund Policy to complete registration."),
  })
  .strict()
  .superRefine((data, ctx) => {
    const hasGaming = data.packageKey !== "tech";
    if (!data.teamName) {
      ctx.addIssue({ code: "custom", path: ["teamName"], message: "Enter your team name." });
    }
    if (!data.teamLeaderName) {
      ctx.addIssue({
        code: "custom",
        path: ["teamLeaderName"],
        message: "Enter the team leader's name.",
      });
    }
    if (!z.string().email().safeParse(data.teamLeaderEmail).success) {
      ctx.addIssue({
        code: "custom",
        path: ["teamLeaderEmail"],
        message: "Enter a valid team leader email.",
      });
    }
    if (!/^[+0-9][0-9\s-]{6,19}$/.test(data.teamLeaderPhone)) {
      ctx.addIssue({
        code: "custom",
        path: ["teamLeaderPhone"],
        message: "Enter a valid team leader phone number.",
      });
    }

    if (hasGaming) {
      if (!data.freefireCategory) {
        ctx.addIssue({
          code: "custom",
          path: ["freefireCategory"],
          message: "Choose a Free Fire category.",
        });
      }
      if (data.teamSize < 4 || data.teamSize > 5) {
        ctx.addIssue({
          code: "custom",
          path: ["teamSize"],
          message:
            "Gaming teams need four required players and may include one optional fifth player.",
        });
      }
      if (!data.teamLeaderFreefireUid) {
        ctx.addIssue({
          code: "custom",
          path: ["teamLeaderFreefireUid"],
          message: "Enter the team leader's Free Fire UID.",
        });
      }
      if (!data.teamLeaderPubgUid) {
        ctx.addIssue({
          code: "custom",
          path: ["teamLeaderPubgUid"],
          message: "Enter the team leader's PUBG UID.",
        });
      }
      for (let index = 0; index < 3; index += 1) {
        const member = data.teamMembers[index];
        if (!member?.fullName) {
          ctx.addIssue({
            code: "custom",
            path: ["teamMembers", index, "fullName"],
            message: `Enter Player ${index + 2}'s name.`,
          });
        }
        if (!member?.freefireUid) {
          ctx.addIssue({
            code: "custom",
            path: ["teamMembers", index, "freefireUid"],
            message: `Enter Player ${index + 2}'s Free Fire UID.`,
          });
        }
        if (!member?.pubgUid) {
          ctx.addIssue({
            code: "custom",
            path: ["teamMembers", index, "pubgUid"],
            message: `Enter Player ${index + 2}'s PUBG UID.`,
          });
        }
      }
      const optionalMember = data.teamMembers[3];
      const optionalFields = [
        optionalMember?.fullName,
        optionalMember?.freefireUid,
        optionalMember?.pubgUid,
      ];
      const hasOptionalMember = optionalFields.some(Boolean);
      if (hasOptionalMember && optionalFields.some((value) => !value)) {
        ctx.addIssue({
          code: "custom",
          path: ["teamMembers", 3],
          message: "Complete all Player 5 details or leave them blank.",
        });
      }
      if (data.teamSize !== (hasOptionalMember ? 5 : 4)) {
        ctx.addIssue({
          code: "custom",
          path: ["teamSize"],
          message: "Team size must match the four required players and optional Player 5.",
        });
      }
    } else {
      if (data.teamSize < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["teamSize"],
          message: "A team must have at least 2 members.",
        });
      }
      const names = data.teamMemberNames
        .split("\n")
        .map((name) => name.trim())
        .filter(Boolean);
      if (names.length !== data.teamSize - 1) {
        ctx.addIssue({
          code: "custom",
          path: ["teamMemberNames"],
          message: `List ${data.teamSize - 1} other team member${data.teamSize === 2 ? "" : "s"}, one per line.`,
        });
      }
    }
  });

export type ComboRegistrationInput = z.input<typeof comboRegistrationSchema>;
export type ComboRegistrationData = z.output<typeof comboRegistrationSchema>;

export function isEventKey(value: unknown): value is EventKey {
  return typeof value === "string" && (eventKeys as readonly string[]).includes(value);
}
