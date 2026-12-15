import { describe, expect, it } from "vitest";

import {
  comboPackageDefinitions,
  comboPackageKeys,
  comboDiscountAmounts,
  comboPriceSettingsSchema,
  comboRegistrationSchema,
  getComboPricing,
  defaultComboPriceSettings,
} from "@/lib/combo-packages";

const participant = {
  fullName: "Aarav Sharma",
  email: "AARAV@EXAMPLE.COM",
  phone: "+977 9812345678",
  school: "Orbit School",
  grade: "Grade 10" as const,
  address: "Kathmandu",
  teamName: "Orbit Crew",
  teamSize: 4,
  teamLeaderName: "Aarav Sharma",
  teamLeaderEmail: "aarav@example.com",
  teamLeaderPhone: "+977 9812345678",
  teamLeaderFreefireUid: "FF-LEAD",
  teamLeaderPubgUid: "PUBG-LEAD",
  teamMembers: [
    { fullName: "Sita Gurung", freefireUid: "FF-2", pubgUid: "PUBG-2" },
    { fullName: "Prabin Thapa", freefireUid: "FF-3", pubgUid: "PUBG-3" },
    { fullName: "Mina Rai", freefireUid: "FF-4", pubgUid: "PUBG-4" },
    { fullName: "", freefireUid: "", pubgUid: "" },
  ],
  teamMemberNames: "",
  experience: "",
  motivation: "",
  paymentReference: "ESW-482901",
  refundPolicyAccepted: true,
};

describe("combo package pricing", () => {
  it("defines exactly the three requested packages and competitions", () => {
    expect(comboPackageKeys).toEqual(["gaming", "tech", "all_in_one"]);
    expect(comboPackageDefinitions.gaming.events).toEqual(["freefire", "pubg", "efootball"]);
    expect(comboPackageDefinitions.tech.events).toEqual(["robotics", "hackathon"]);
    expect(comboPackageDefinitions.all_in_one.events).toHaveLength(5);
  });

  it("calculates each package price from its selected discount", () => {
    expect(getComboPricing("gaming", defaultComboPriceSettings)).toMatchObject({
      originalPrice: 2200,
      discountedPrice: 2000,
      savings: 200,
    });
    expect(getComboPricing("tech", defaultComboPriceSettings).savings).toBe(500);
    expect(
      getComboPricing("tech", {
        ...defaultComboPriceSettings,
        tech: { enabled: true, discountAmount: 700 },
      }),
    ).toMatchObject({ originalPrice: 4000, discountedPrice: 3300, savings: 700 });
    expect(getComboPricing("all_in_one", defaultComboPriceSettings)).toMatchObject({
      originalPrice: 6200,
      discountedPrice: 5800,
      savings: 400,
    });
    for (const packageKey of comboPackageKeys) {
      for (const discountAmount of comboDiscountAmounts) {
        const settings = {
          ...defaultComboPriceSettings,
          [packageKey]: { enabled: true, discountAmount },
        };
        expect(getComboPricing(packageKey, settings).savings).toBe(discountAmount);
        expect(comboPriceSettingsSchema.safeParse(settings).success).toBe(true);
      }
    }
    expect(
      comboPriceSettingsSchema.safeParse({
        ...defaultComboPriceSettings,
        gaming: { enabled: true, discountAmount: 250 },
      }).success,
    ).toBe(false);
  });
});

describe("combo registration validation", () => {
  it("requires a complete gaming roster and Free Fire category", () => {
    const data = {
      ...participant,
      packageKey: "gaming" as const,
      freefireCategory: "freefire_br" as const,
    };
    expect(comboRegistrationSchema.safeParse(data).success).toBe(true);
    expect(comboRegistrationSchema.safeParse({ ...data, discountedPrice: 1 }).success).toBe(false);
    expect(
      comboRegistrationSchema.safeParse({ ...data, freefireCategory: undefined }).success,
    ).toBe(false);
    expect(
      comboRegistrationSchema.safeParse({
        ...data,
        teamMembers: [
          { ...participant.teamMembers[0], freefireUid: "" },
          ...participant.teamMembers.slice(1),
        ],
      }).success,
    ).toBe(false);
  });

  it("requires one team member name per Tech Combo slot", () => {
    const result = comboRegistrationSchema.safeParse({
      ...participant,
      packageKey: "tech",
      teamSize: 3,
      teamMemberNames: "Sita Gurung",
      teamLeaderFreefireUid: "",
      teamLeaderPubgUid: "",
      teamMembers: [],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "teamMemberNames")).toBe(true);
    }
  });
});
