import { describe, expect, it } from "vitest";
import { registrationSchema, splitTeamMemberNames } from "@/lib/registration-schema";
import { registrationsToCsv } from "@/lib/csv";
import { formatFee } from "@/lib/event-data";
import type { AdminRegistration } from "@/lib/registrations.functions";

const validParticipant = {
  fullName: "Aarav Sharma",
  email: "AARAV@EXAMPLE.COM",
  phone: "+977 9812345678",
  school: "Orbit School",
  grade: "Grade 10",
  address: "Kathmandu",
  event: "hackathon" as const,
  participationType: "individual" as const,
  teamName: "",
  teamSize: 1,
  teamLeaderName: "",
  teamLeaderEmail: "",
  teamLeaderPhone: "",
  teamMemberNames: "",
  experience: "",
  motivation: "",
  paymentReference: "ESW-482901",
};

describe("IT JATRAA registration rules", () => {
  it("accepts an individual registration and normalizes email casing", () => {
    const result = registrationSchema.parse(validParticipant);
    expect(result.email).toBe("aarav@example.com");
    expect(result.teamSize).toBe(1);
  });

  it("rejects an invalid phone number", () => {
    const result = registrationSchema.safeParse({ ...validParticipant, phone: "abc" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["phone"]);
  });

  it("requires a transaction reference and labels fees once per team", () => {
    expect(
      registrationSchema.safeParse({ ...validParticipant, paymentReference: "" }).success,
    ).toBe(false);
    expect(formatFee(2000)).toBe("Rs. 2,000 per team");
  });

  it("requires a Free Fire category and accepts both BR and CS", () => {
    const missingCategory = registrationSchema.safeParse({
      ...validParticipant,
      event: "freefire",
    });
    expect(missingCategory.success).toBe(false);
    expect(missingCategory.error?.issues.some((issue) => issue.path[0] === "eventOption")).toBe(
      true,
    );

    for (const eventOption of ["freefire_br", "freefire_cs"] as const) {
      expect(
        registrationSchema.safeParse({ ...validParticipant, event: "freefire", eventOption })
          .success,
      ).toBe(true);
    }
  });

  it("requires a team name and leader information for team participation", () => {
    const result = registrationSchema.safeParse({
      ...validParticipant,
      participationType: "team",
      teamSize: 2,
    });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path[0]);
    expect(paths).toContain("teamName");
    expect(paths).toContain("teamLeaderName");
  });

  it("enforces the published Free Fire BR and PUBG squad roster sizes", () => {
    const teamRegistration = (event: "freefire" | "pubg", teamSize: number) => ({
      ...validParticipant,
      event,
      eventOption: event === "freefire" ? ("freefire_br" as const) : null,
      participationType: "team" as const,
      teamSize,
      teamName: "Orbit Crew",
      teamLeaderName: "Aarav Sharma",
      teamLeaderEmail: "aarav@example.com",
      teamLeaderPhone: "+977 9812345678",
      teamMemberNames: Array.from(
        { length: teamSize - 1 },
        (_, index) => `Player ${index + 2}`,
      ).join("\n"),
    });

    expect(registrationSchema.safeParse(teamRegistration("freefire", 3)).success).toBe(false);
    expect(registrationSchema.safeParse(teamRegistration("freefire", 4)).success).toBe(true);
    expect(registrationSchema.safeParse(teamRegistration("freefire", 6)).success).toBe(false);
    expect(registrationSchema.safeParse(teamRegistration("pubg", 4)).success).toBe(true);
    expect(registrationSchema.safeParse(teamRegistration("pubg", 7)).success).toBe(false);
  });

  it("requires one other member name per team slot beyond the leader", () => {
    const result = registrationSchema.safeParse({
      ...validParticipant,
      participationType: "team",
      teamSize: 3,
      teamName: "Orbital Coders",
      teamLeaderName: "Aarav Sharma",
      teamLeaderEmail: "aarav@example.com",
      teamLeaderPhone: "+977 9812345678",
      teamMemberNames: "Sita Gurung",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((issue) => issue.path[0] === "teamMemberNames")).toBe(true);
  });

  it("splits team member names one per line and ignores blank lines", () => {
    expect(splitTeamMemberNames("Sita Gurung\n\nPrabin Thapa\n")).toEqual([
      "Sita Gurung",
      "Prabin Thapa",
    ]);
  });
});

describe("registration CSV export", () => {
  it("escapes quoted values and preserves the registration ID", () => {
    const row: AdminRegistration = {
      id: "7e57e7df-c135-4e9f-8f28-c56a97f156de",
      registration_code: "TF83-ABC12345",
      full_name: 'Aarav "Ace" Sharma',
      email: "aarav@example.com",
      phone: "+9779812345678",
      school: "Orbit School",
      grade: "10",
      address: "Kathmandu",
      event: "freefire",
      event_option: "freefire_cs",
      participation_type: "individual",
      team_name: null,
      team_size: 1,
      team_leader_name: null,
      team_leader_email: null,
      team_leader_phone: null,
      team_members: [],
      experience: null,
      motivation: null,
      registration_fee: 1000,
      payment_reference: "ESW-482901",
      payment_status: "submitted",
      payment_verified_at: null,
      status: "pending",
      created_at: "2026-12-09T00:00:00Z",
      updated_at: "2026-12-09T00:00:00Z",
    };
    const csv = registrationsToCsv([row]);
    expect(csv).toContain("TF83-ABC12345");
    expect(csv).toContain('"Aarav ""Ace"" Sharma"');
    expect(csv).toContain("Event category");
    expect(csv).toContain("CS — Clash Squad");
    expect(csv).toContain("Payment reference");
    expect(csv).toContain("ESW-482901");
  });
});
