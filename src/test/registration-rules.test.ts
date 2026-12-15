import { describe, expect, it } from "vitest";
import { registrationSchema, splitTeamMemberNames } from "@/lib/registration-schema";
import { eventProtocol, events, formatEventFee } from "@/lib/event-data";
import { defaultSiteContent, getSiteEventFee } from "@/lib/site-content";
import { registrationsToCsv } from "@/lib/csv";
import type { AdminRegistration } from "@/lib/registrations.functions";

const validParticipant = {
  fullName: "Aarav Sharma",
  email: "AARAV@EXAMPLE.COM",
  phone: "+977 9812345678",
  school: "Orbit School",
  grade: "Grade 10",
  address: "Kathmandu",
  event: "hackathon" as const,
  participationType: "team" as const,
  teamName: "Orbit Crew",
  teamSize: 2,
  teamLeaderName: "Aarav Sharma",
  teamLeaderEmail: "AARAV@EXAMPLE.COM",
  teamLeaderPhone: "+977 9812345678",
  teamMemberNames: "Sita Gurung",
  experience: "",
  motivation: "",
  paymentReference: "ESW-482901",
  refundPolicyAccepted: true,
};

describe("IT JATRAA registration rules", () => {
  it("accepts a team registration and normalizes email casing", () => {
    const result = registrationSchema.parse(validParticipant);
    expect(result.email).toBe("aarav@example.com");
    expect(result.teamSize).toBe(2);
  });

  it("rejects individual participation outside E-Football and Robo Battle", () => {
    const result = registrationSchema.safeParse({
      ...validParticipant,
      event: "hackathon",
      participationType: "individual",
      teamSize: 1,
      teamName: "",
      teamMemberNames: "",
    });
    expect(result.success).toBe(false);
    expect(
      result.error?.issues.some(
        (issue) =>
          issue.path[0] === "participationType" &&
          issue.message === "Team participation is required for this event.",
      ),
    ).toBe(true);
  });

  it("rejects an invalid phone number", () => {
    const result = registrationSchema.safeParse({ ...validParticipant, phone: "abc" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["phone"]);
  });

  it("requires a transaction reference and labels event fees by registration unit", () => {
    expect(
      registrationSchema.safeParse({ ...validParticipant, paymentReference: "" }).success,
    ).toBe(false);
    expect(formatEventFee("hackathon", 2000)).toBe("Rs. 2,000 per team");
    expect(formatEventFee("efootball", 600)).toBe("Rs. 600 per participant");
  });

  it("requires acknowledgement of the Refund Policy", () => {
    const result = registrationSchema.safeParse({
      ...validParticipant,
      refundPolicyAccepted: false,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.some((issue) => issue.path[0] === "refundPolicyAccepted")).toBe(
      true,
    );
  });

  it("allows E-Football as an individual entry only", () => {
    expect(
      registrationSchema.safeParse({
        ...validParticipant,
        event: "efootball",
        participationType: "individual",
        teamSize: 1,
        teamName: "",
        teamLeaderName: "",
        teamLeaderEmail: "",
        teamLeaderPhone: "",
        teamMemberNames: "",
      }).success,
    ).toBe(true);
    const teamRegistration = registrationSchema.safeParse({
      ...validParticipant,
      event: "efootball",
      participationType: "team",
      teamSize: 2,
      teamName: "Orbit Crew",
      teamLeaderName: "Aarav Sharma",
      teamLeaderEmail: "aarav@example.com",
      teamLeaderPhone: "+977 9812345678",
      teamMemberNames: "Sita Gurung",
    });
    expect(teamRegistration.success).toBe(false);
    expect(
      teamRegistration.error?.issues.some(
        (issue) =>
          issue.path[0] === "participationType" &&
          issue.message === "E-Football registration is individual only.",
      ),
    ).toBe(true);

    const efootball = events.find((event) => event.key === "efootball");
    expect(efootball?.description).toContain("individually");
    expect(efootball?.highlights).toContain("Individual registration only");
  });

  it("includes the mandatory student ID rule in event regulations", () => {
    expect(eventProtocol.join(" ")).toContain("valid College/School Identity Card (ID Card)");
    expect(eventProtocol.join(" ")).toContain("denied entry or participation");
  });

  it("requires a valid Free Fire category", () => {
    const freeFireTeam = {
      ...validParticipant,
      event: "freefire" as const,
      teamSize: 4,
      teamLeaderUid: "123456789",
      teamMembers: Array.from({ length: 4 }, (_, index) => ({
        fullName: index < 3 ? `Player ${index + 2}` : "",
        uid: index < 3 ? `UID-${index + 2}` : "",
      })),
    };
    const missingCategory = registrationSchema.safeParse({
      ...freeFireTeam,
      event: "freefire",
    });
    expect(missingCategory.success).toBe(false);
    expect(missingCategory.error?.issues.some((issue) => issue.path[0] === "eventOption")).toBe(
      true,
    );

    expect(
      registrationSchema.safeParse({
        ...freeFireTeam,
        event: "freefire",
        eventOption: "freefire_br",
      }).success,
    ).toBe(true);
    expect(
      registrationSchema.safeParse({
        ...freeFireTeam,
        event: "freefire",
        eventOption: "freefire_cs",
      }).success,
    ).toBe(true);
  });

  it("requires a team name and leader information for team participation", () => {
    const result = registrationSchema.safeParse({
      ...validParticipant,
      participationType: "team",
      teamSize: 2,
      teamName: "",
      teamLeaderName: "",
      teamLeaderEmail: "",
      teamLeaderPhone: "",
      teamMemberNames: "",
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
      teamLeaderUid: "123456789",
      teamMembers: Array.from({ length: 4 }, (_, index) => ({
        fullName: index < teamSize - 1 ? `Player ${index + 2}` : "",
        uid: index < teamSize - 1 ? `UID-${index + 2}` : "",
      })),
    });

    expect(registrationSchema.safeParse(teamRegistration("freefire", 3)).success).toBe(false);
    expect(registrationSchema.safeParse(teamRegistration("freefire", 4)).success).toBe(true);
    expect(registrationSchema.safeParse(teamRegistration("freefire", 6)).success).toBe(false);
    expect(registrationSchema.safeParse(teamRegistration("pubg", 4)).success).toBe(true);
    expect(registrationSchema.safeParse(teamRegistration("pubg", 7)).success).toBe(false);
  });

  it("uses the selected Free Fire category fee", () => {
    expect(getSiteEventFee(defaultSiteContent, "freefire", "freefire_br")).toBe(800);
    expect(getSiteEventFee(defaultSiteContent, "freefire", "freefire_cs")).toBe(500);
  });

  it("allows Robo Battle and rejects the removed Robo Race category", () => {
    expect(
      registrationSchema.safeParse({
        ...validParticipant,
        event: "robotics",
        eventOption: "robo_battle",
      }).success,
    ).toBe(true);
    expect(
      registrationSchema.safeParse({
        ...validParticipant,
        event: "robotics",
        eventOption: "robo_race",
      }).success,
    ).toBe(false);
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
      event_option: "freefire_br",
      participation_type: "individual",
      team_name: null,
      team_size: 1,
      team_leader_name: null,
      team_leader_email: null,
      team_leader_phone: null,
      team_logo_mime: null,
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
    expect(csv).toContain("BR — Battle Royale");
    expect(csv).toContain("Payment reference");
    expect(csv).toContain("ESW-482901");
  });
});
