import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getAppEnvironmentValue, requireAppDatabase } from "@/lib/cloudflare-env";
import type { D1Database } from "@/lib/d1-database";
import {
  eventKeys,
  paymentStatuses,
  registrationSchema,
  registrationStatuses,
  splitTeamMemberNames,
  type EventKey,
  type PaymentStatus,
  type RegistrationStatus,
} from "@/lib/registration-schema";
import {
  comboPackageDefinitions,
  comboPackageKeys,
  comboPriceSettingsSchema,
  comboRegistrationSchema,
  getComboPricing,
  isEventKey,
  type ComboPackageKey,
} from "@/lib/combo-packages";
import { getSiteEventFee } from "@/lib/site-content";
import { readSiteContent } from "@/lib/site-content-database";

const maximumProofBytes = 1_000_000;

const registrationSubmissionSchema = registrationSchema.extend({
  paymentProofDataUrl: z.string().max(1_400_000),
  teamLogoDataUrl: z.string().max(1_400_000).optional(),
});
const comboRegistrationSubmissionSchema = comboRegistrationSchema.and(
  z.object({
    paymentProofDataUrl: z.string().max(1_400_000),
    teamLogoDataUrl: z.string().max(1_400_000).optional(),
  }),
);

type AvailabilityRow = { event: EventKey; is_open: number };
type RegistrationRow = Omit<AdminRegistration, "team_members"> & {
  team_members: string;
};

function isImageSignature(bytes: Uint8Array, mimeType: string) {
  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)
    );
  }
  if (mimeType === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  }
  return (
    mimeType === "image/webp" &&
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP"
  );
}

function decodePaymentProof(dataUrl: string) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) {
    throw new Error("Upload a valid JPEG, PNG, or WebP payment screenshot.");
  }

  const mimeType = match[1]!;
  const binary = atob(match[2]!);
  if (binary.length === 0 || binary.length > maximumProofBytes) {
    throw new Error("The payment screenshot must be no larger than 1 MB.");
  }

  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  if (!isImageSignature(bytes, mimeType)) {
    throw new Error("The uploaded file does not match its image format.");
  }

  return { bytes, mimeType };
}

function decodeOptionalTeamLogo(dataUrl: string | undefined) {
  if (!dataUrl) return { bytes: null, mimeType: null };
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) throw new Error("Upload a valid JPEG, PNG, or WebP team logo.");
  const mimeType = match[1]!;
  const binary = atob(match[2]!);
  if (binary.length === 0 || binary.length > maximumProofBytes) {
    throw new Error("The team logo must be no larger than 1 MB.");
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  if (!isImageSignature(bytes, mimeType)) {
    throw new Error("The team logo does not match its image format.");
  }
  return { bytes, mimeType };
}

function parseTeamMembers(value: string) {
  let decoded: unknown;
  try {
    decoded = JSON.parse(value);
  } catch (error) {
    throw new Error("A saved registration has invalid team member data.", { cause: error });
  }
  if (
    !Array.isArray(decoded) ||
    !decoded.every((name: unknown): name is string => typeof name === "string")
  ) {
    throw new Error("A saved registration has invalid team member data.");
  }
  return decoded;
}

export const getEventAvailability = createServerFn({ method: "GET" }).handler(async () => {
  const database = await requireAppDatabase();
  const { results } = await database
    .prepare("SELECT event, is_open FROM event_settings ORDER BY event")
    .all<AvailabilityRow>();
  return results.map((item) => ({ event: item.event, is_open: item.is_open === 1 }));
});

export async function readComboPriceSettings(database: D1Database) {
  const { results } = await database
    .prepare("SELECT package_key, is_enabled, discounted_price FROM combo_package_settings")
    .all<{ package_key: ComboPackageKey; is_enabled: number; discounted_price: number }>();
  const settings = {
    gaming: { enabled: false },
    tech: { enabled: false, discountedPrice: 3500 as 3500 | 3750 },
    all_in_one: { enabled: false },
  };
  for (const row of results) {
    if (!comboPackageKeys.includes(row.package_key)) continue;
    if (row.package_key === "tech") {
      if (row.discounted_price !== 3500 && row.discounted_price !== 3750) {
        throw new Error("The configured Tech Combo price is invalid.");
      }
      settings.tech = {
        enabled: row.is_enabled === 1,
        discountedPrice: row.discounted_price,
      };
    } else {
      settings[row.package_key] = { enabled: row.is_enabled === 1 };
    }
  }
  if (results.length !== comboPackageKeys.length) {
    throw new Error("Combo package settings are missing. Apply the latest database migration.");
  }
  return comboPriceSettingsSchema.parse(settings);
}

export const getComboPriceSettings = createServerFn({ method: "GET" }).handler(async () =>
  readComboPriceSettings(await requireAppDatabase()),
);

export const submitRegistration = createServerFn({ method: "POST" })
  .validator((input: unknown) => registrationSubmissionSchema.parse(input))
  .handler(async ({ data }) => {
    const database = await requireAppDatabase();
    const eventSetting = await database
      .prepare("SELECT is_open FROM event_settings WHERE event = ? LIMIT 1")
      .bind(data.event)
      .first<{ is_open: number }>();

    if (!eventSetting) {
      throw new Error("We could not verify event availability. Please try again.");
    }
    if (eventSetting.is_open !== 1) {
      throw new Error("Registration for this event is currently closed.");
    }

    const proof = decodePaymentProof(data.paymentProofDataUrl);
    const teamLogo = decodeOptionalTeamLogo(
      data.event === "freefire" || data.event === "pubg" ? data.teamLogoDataUrl : undefined,
    );
    const { content } = await readSiteContent(database);
    if (
      !content.payment.recipientOneQrUrl ||
      !content.payment.recipientOneName ||
      !content.payment.recipientOnePhone ||
      !content.payment.recipientTwoQrUrl ||
      !content.payment.recipientTwoName ||
      !content.payment.recipientTwoPhone
    ) {
      throw new Error("eSewa payment details are not set up yet. Please contact the organizers.");
    }
    const registrationFee = getSiteEventFee(content, data.event, data.eventOption);
    const duplicateReference = await database
      .prepare(
        "SELECT registration_code FROM registration_payment_reference_claims WHERE lower(payment_reference) = lower(?) LIMIT 1",
      )
      .bind(data.paymentReference)
      .first<{ registration_code: string }>();
    if (duplicateReference) {
      throw new Error("This eSewa transaction reference has already been submitted.");
    }
    const isTeam = data.participationType === "team";
    const registrationId = crypto.randomUUID();
    const registrationCode = `ITJ-${crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase()}`;
    const createdAt = new Date().toISOString();
    const teamMembers = isTeam
      ? data.event === "freefire" || data.event === "pubg"
        ? [
            data.teamLeaderName!.trim() +
              (data.teamLeaderUid ? ` — UID: ${data.teamLeaderUid.trim()}` : ""),
            ...data.teamMembers
              .filter((member) => member.fullName?.trim())
              .map((member) => `${member.fullName!.trim()} — UID: ${member.uid!.trim()}`),
          ]
        : splitTeamMemberNames(data.teamMemberNames ?? "")
      : [];

    let registration: { registration_code: string; event: string; full_name: string } | null;
    try {
      await database
        .prepare(
          "INSERT INTO registration_event_claims (id, registration_code, email, event, registration_type) VALUES (?, ?, ?, ?, 'individual')",
        )
        .bind(registrationId, registrationCode, data.email, data.event)
        .run();
      await database
        .prepare(
          "INSERT INTO registration_payment_reference_claims (registration_code, payment_reference) VALUES (?, ?)",
        )
        .bind(registrationCode, data.paymentReference)
        .run();
      registration = await database
        .prepare(
          `INSERT INTO registrations (
            id, registration_code, full_name, email, phone, school, grade, address,
            event, event_option, registration_fee, participation_type, team_name, team_size,
            team_leader_name, team_leader_email, team_leader_phone, team_logo, team_logo_mime,
            team_members, experience,
            motivation, payment_reference, payment_proof, payment_proof_mime, payment_status,
            payment_verified_at, status, created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            'submitted', NULL, 'pending', ?, ?
          )
          RETURNING registration_code, event, full_name`,
        )
        .bind(
          registrationId,
          registrationCode,
          data.fullName,
          data.email,
          data.phone,
          data.school,
          data.grade,
          data.address,
          data.event,
          data.eventOption ?? null,
          registrationFee,
          data.participationType,
          isTeam ? data.teamName!.trim() : null,
          isTeam ? data.teamSize : 1,
          isTeam ? data.teamLeaderName!.trim() : null,
          isTeam ? data.teamLeaderEmail!.trim().toLowerCase() : null,
          isTeam ? data.teamLeaderPhone!.trim() : null,
          isTeam ? teamLogo.bytes : null,
          isTeam ? teamLogo.mimeType : null,
          JSON.stringify(teamMembers),
          data.experience?.trim() || null,
          data.motivation?.trim() || null,
          data.paymentReference,
          proof.bytes,
          proof.mimeType,
          createdAt,
          createdAt,
        )
        .first<{ registration_code: string; event: string; full_name: string }>();
    } catch (error) {
      await database
        .prepare("DELETE FROM registration_event_claims WHERE registration_code = ?")
        .bind(registrationCode)
        .run();
      await database
        .prepare("DELETE FROM registration_payment_reference_claims WHERE registration_code = ?")
        .bind(registrationCode)
        .run();
      const message = error instanceof Error ? error.message : "";
      if (
        message.includes("registrations_unique_email_event") ||
        message.includes("registrations_unique_payment_reference") ||
        message.includes("registration_event_claims_unique_email_event")
      ) {
        if (
          message.includes("registrations_unique_payment_reference") ||
          message.includes("registration_payment_reference_claims_unique_reference")
        ) {
          throw new Error("This eSewa transaction reference has already been submitted.");
        }
        throw new Error("This email is already registered for the selected event.");
      }
      throw new Error(
        "Your registration could not be saved. Please review your details and try again.",
        {
          cause: error,
        },
      );
    }

    if (!registration) {
      throw new Error("Your registration could not be saved. Please try again.");
    }

    const statusEmail = await sendRegistrationStatusEmail(
      {
        full_name: registration.full_name,
        email: data.email,
        registration_code: registration.registration_code,
        event: data.event,
      },
      "pending",
    );

    return {
      registrationCode: registration.registration_code,
      event: registration.event as EventKey,
      eventOption: data.eventOption ?? null,
      fullName: registration.full_name,
      registrationFee,
      statusEmail,
    };
  });

export const submitComboRegistration = createServerFn({ method: "POST" })
  .validator((input: unknown) => comboRegistrationSubmissionSchema.parse(input))
  .handler(async ({ data }) => {
    const database = await requireAppDatabase();
    const settings = await readComboPriceSettings(database);
    if (!settings[data.packageKey].enabled) {
      throw new Error("This combo package is currently unavailable.");
    }
    const pricing = getComboPricing(data.packageKey, settings);
    const events = comboPackageDefinitions[data.packageKey].events;
    const placeholders = events.map(() => "?").join(", ");
    const { results: eventSettings } = await database
      .prepare(`SELECT event, is_open FROM event_settings WHERE event IN (${placeholders})`)
      .bind(...events)
      .all<AvailabilityRow>();
    if (
      eventSettings.length !== events.length ||
      eventSettings.some(({ is_open }) => is_open !== 1)
    ) {
      throw new Error("One or more competitions in this combo are currently closed.");
    }

    const proof = decodePaymentProof(data.paymentProofDataUrl);
    const teamLogo = decodeOptionalTeamLogo(
      data.packageKey !== "tech" ? data.teamLogoDataUrl : undefined,
    );
    const { content } = await readSiteContent(database);
    if (
      !content.payment.recipientOneQrUrl ||
      !content.payment.recipientOneName ||
      !content.payment.recipientOnePhone ||
      !content.payment.recipientTwoQrUrl ||
      !content.payment.recipientTwoName ||
      !content.payment.recipientTwoPhone
    ) {
      throw new Error("eSewa payment details are not set up yet. Please contact the organizers.");
    }
    const duplicateReference = await database
      .prepare(
        "SELECT registration_code FROM registration_payment_reference_claims WHERE lower(payment_reference) = lower(?) LIMIT 1",
      )
      .bind(data.paymentReference)
      .first<{ registration_code: string }>();
    if (duplicateReference) {
      throw new Error("This eSewa transaction reference has already been submitted.");
    }

    const registrationId = crypto.randomUUID();
    const registrationCode = `ITJ-${crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase()}`;
    const createdAt = new Date().toISOString();
    const selectedCompetitions = events.map((event) => ({
      event,
      eventOption:
        event === "freefire" ? data.freefireCategory : event === "robotics" ? "robo_battle" : null,
    }));
    try {
      await database
        .prepare(
          "INSERT INTO registration_payment_reference_claims (registration_code, payment_reference) VALUES (?, ?)",
        )
        .bind(registrationCode, data.paymentReference)
        .run();
      for (const event of events) {
        await database
          .prepare(
            "INSERT INTO registration_event_claims (id, registration_code, email, event, registration_type) VALUES (?, ?, ?, ?, 'combo')",
          )
          .bind(`${registrationId}:${event}`, registrationCode, data.email, event)
          .run();
      }

      await database
        .prepare(
          `INSERT INTO combo_registrations (
            id, registration_code, package_key, full_name, email, phone, school, grade, address,
            selected_competitions, original_price, discounted_price, savings, freefire_category,
            team_name, team_size, team_leader_name, team_leader_email, team_leader_phone,
            team_leader_freefire_uid, team_leader_pubg_uid,
            team_logo, team_logo_mime, team_members, experience, motivation, payment_reference, payment_proof,
            payment_proof_mime, payment_status, payment_verified_at, status, created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, 'submitted', NULL, 'pending', ?, ?
          )`,
        )
        .bind(
          registrationId,
          registrationCode,
          data.packageKey,
          data.fullName,
          data.email,
          data.phone,
          data.school,
          data.grade,
          data.address,
          JSON.stringify(selectedCompetitions),
          pricing.originalPrice,
          pricing.discountedPrice,
          pricing.savings,
          data.freefireCategory ?? null,
          data.teamName,
          data.teamSize,
          data.teamLeaderName,
          data.teamLeaderEmail.toLowerCase(),
          data.teamLeaderPhone,
          data.packageKey === "tech" ? null : data.teamLeaderFreefireUid,
          data.packageKey === "tech" ? null : data.teamLeaderPubgUid,
          teamLogo.bytes,
          teamLogo.mimeType,
          JSON.stringify(
            data.packageKey === "tech"
              ? data.teamMemberNames
                  .split("\n")
                  .map((name) => name.trim())
                  .filter(Boolean)
              : data.teamMembers
                  .filter((member) => member.fullName)
                  .map((member) => ({
                    ...member,
                    freefireUid: member.freefireUid,
                    pubgUid: member.pubgUid,
                  })),
          ),
          data.experience || null,
          data.motivation || null,
          data.paymentReference,
          proof.bytes,
          proof.mimeType,
          createdAt,
          createdAt,
        )
        .run();
    } catch (error) {
      await database
        .prepare("DELETE FROM registration_event_claims WHERE registration_code = ?")
        .bind(registrationCode)
        .run();
      await database
        .prepare("DELETE FROM registration_payment_reference_claims WHERE registration_code = ?")
        .bind(registrationCode)
        .run();
      const message = error instanceof Error ? error.message : "";
      if (message.includes("registration_event_claims_unique_email_event")) {
        throw new Error(
          "This email is already registered for one or more competitions in this combo.",
        );
      }
      if (message.includes("registration_payment_reference_claims_unique_reference")) {
        throw new Error("This eSewa transaction reference has already been submitted.");
      }
      throw new Error(
        "Your combo registration could not be saved. Please review your details and try again.",
        { cause: error },
      );
    }

    const statusEmail = await sendRegistrationStatusEmail(
      {
        full_name: data.fullName,
        email: data.email,
        registration_code: registrationCode,
        event: pricing.name,
      },
      "pending",
    );
    return {
      registrationCode,
      packageKey: data.packageKey,
      packageName: pricing.name,
      competitions: selectedCompetitions,
      originalPrice: pricing.originalPrice,
      discountedPrice: pricing.discountedPrice,
      savings: pricing.savings,
      fullName: data.fullName,
      statusEmail,
    };
  });

export const adminFiltersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  event: z.enum(["all", ...eventKeys]).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
});

export type AdminRegistration = {
  id: string;
  registration_code: string;
  full_name: string;
  email: string;
  phone: string;
  school: string;
  grade: string;
  address: string;
  event: EventKey;
  event_option: string | null;
  registration_fee: number;
  participation_type: "individual" | "team";
  team_name: string | null;
  team_size: number;
  team_leader_name: string | null;
  team_leader_email: string | null;
  team_leader_phone: string | null;
  team_logo_mime: string | null;
  team_members: string[];
  experience: string | null;
  motivation: string | null;
  payment_reference: string;
  payment_status: PaymentStatus;
  payment_verified_at: string | null;
  status: RegistrationStatus;
  created_at: string;
  updated_at: string;
};

export type AdminComboRegistration = {
  id: string;
  registration_code: string;
  package_key: ComboPackageKey;
  full_name: string;
  email: string;
  phone: string;
  school: string;
  grade: string;
  address: string;
  selected_competitions: Array<{ event: EventKey; eventOption: string | null }>;
  original_price: number;
  discounted_price: number;
  savings: number;
  team_name: string;
  team_size: number;
  team_leader_name: string;
  team_leader_email: string;
  team_leader_phone: string;
  team_leader_freefire_uid: string | null;
  team_leader_pubg_uid: string | null;
  team_logo_mime: string | null;
  team_members: Array<string | { fullName: string; freefireUid: string; pubgUid: string }>;
  payment_reference: string;
  payment_status: PaymentStatus;
  payment_verified_at: string | null;
  status: RegistrationStatus;
  created_at: string;
  updated_at: string;
};

type AdminComboRegistrationRow = Omit<
  AdminComboRegistration,
  "selected_competitions" | "team_members"
> & {
  selected_competitions: string;
  team_members: string;
};

export async function listStoredComboRegistrations(database: D1Database) {
  const { results } = await database
    .prepare(
      `SELECT id, registration_code, package_key, full_name, email, phone, school, grade,
        address, selected_competitions, original_price, discounted_price, savings, team_name,
        team_size, team_leader_name, team_leader_email, team_leader_phone, team_logo_mime,
        team_leader_freefire_uid, team_leader_pubg_uid, team_members,
        payment_reference, payment_status, payment_verified_at, status, created_at, updated_at
       FROM combo_registrations ORDER BY created_at DESC`,
    )
    .all<AdminComboRegistrationRow>();
  return results.map((row) => {
    let selectedCompetitions: AdminComboRegistration["selected_competitions"];
    let teamMembers: AdminComboRegistration["team_members"];
    try {
      selectedCompetitions = JSON.parse(row.selected_competitions);
      teamMembers = JSON.parse(row.team_members);
    } catch (error) {
      throw new Error("A saved combo registration has invalid competition or team data.", {
        cause: error,
      });
    }
    if (
      !Array.isArray(selectedCompetitions) ||
      !selectedCompetitions.every(
        (item: unknown) =>
          typeof item === "object" &&
          item !== null &&
          "event" in item &&
          eventKeys.includes((item as { event: EventKey }).event),
      ) ||
      !Array.isArray(teamMembers)
    ) {
      throw new Error("A saved combo registration has invalid competition or team data.");
    }
    return { ...row, selected_competitions: selectedCompetitions, team_members: teamMembers };
  });
}

export async function getStoredComboPaymentProof(database: D1Database, id: string) {
  const row = await database
    .prepare(
      "SELECT payment_proof, payment_proof_mime FROM combo_registrations WHERE id = ? LIMIT 1",
    )
    .bind(id)
    .first<{ payment_proof: ArrayBuffer | Uint8Array; payment_proof_mime: string }>();
  if (!row) throw new Error("The combo payment screenshot could not be found.");
  const bytes =
    row.payment_proof instanceof Uint8Array ? row.payment_proof : new Uint8Array(row.payment_proof);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return `data:${row.payment_proof_mime};base64,${btoa(binary)}`;
}

export async function getStoredComboTeamLogo(database: D1Database, id: string) {
  const row = await database
    .prepare("SELECT team_logo, team_logo_mime FROM combo_registrations WHERE id = ? LIMIT 1")
    .bind(id)
    .first<{ team_logo: ArrayBuffer | Uint8Array | null; team_logo_mime: string | null }>();
  if (!row?.team_logo || !row.team_logo_mime) return null;
  const bytes =
    row.team_logo instanceof Uint8Array ? row.team_logo : new Uint8Array(row.team_logo);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return `data:${row.team_logo_mime};base64,${btoa(binary)}`;
}

export const updateStoredRegistrationStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(registrationStatuses),
});

export const updateStoredPaymentStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(paymentStatuses),
});

export async function listStoredRegistrations(database: D1Database) {
  const { results } = await database
    .prepare(
      `SELECT id, registration_code, full_name, email, phone, school, grade, address, event,
        event_option, registration_fee, participation_type, team_name, team_size,
        team_leader_name, team_leader_email, team_leader_phone, team_logo_mime, team_members, experience,
        motivation, payment_reference, payment_status, payment_verified_at, status,
        created_at, updated_at
       FROM registrations
       ORDER BY created_at DESC`,
    )
    .all<RegistrationRow>();

  return results.map((row) => ({ ...row, team_members: parseTeamMembers(row.team_members) }));
}

export async function getStoredPaymentProof(database: D1Database, id: string) {
  const row = await database
    .prepare("SELECT payment_proof, payment_proof_mime FROM registrations WHERE id = ? LIMIT 1")
    .bind(id)
    .first<{ payment_proof: ArrayBuffer | Uint8Array; payment_proof_mime: string }>();
  if (!row) throw new Error("The payment screenshot could not be found.");

  const bytes =
    row.payment_proof instanceof Uint8Array ? row.payment_proof : new Uint8Array(row.payment_proof);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return `data:${row.payment_proof_mime};base64,${btoa(binary)}`;
}

export async function getStoredTeamLogo(database: D1Database, id: string) {
  const row = await database
    .prepare("SELECT team_logo, team_logo_mime FROM registrations WHERE id = ? LIMIT 1")
    .bind(id)
    .first<{ team_logo: ArrayBuffer | Uint8Array | null; team_logo_mime: string | null }>();
  if (!row?.team_logo || !row.team_logo_mime) return null;
  const bytes =
    row.team_logo instanceof Uint8Array ? row.team_logo : new Uint8Array(row.team_logo);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return `data:${row.team_logo_mime};base64,${btoa(binary)}`;
}

export async function updateStoredComboPaymentStatus(
  database: D1Database,
  id: string,
  status: PaymentStatus,
) {
  const registration = await database
    .prepare("SELECT id FROM combo_registrations WHERE id = ? LIMIT 1")
    .bind(id)
    .first<{ id: string }>();
  if (!registration) throw new Error("The combo registration could not be found.");
  const now = new Date().toISOString();
  await database
    .prepare(
      "UPDATE combo_registrations SET payment_status = ?, payment_verified_at = ?, updated_at = ? WHERE id = ?",
    )
    .bind(status, status === "verified" ? now : null, now, id)
    .run();
}

export async function updateStoredComboRegistrationStatus(
  database: D1Database,
  id: string,
  status: RegistrationStatus,
) {
  const registration = await database
    .prepare(
      "SELECT payment_status, full_name, email, registration_code, package_key FROM combo_registrations WHERE id = ? LIMIT 1",
    )
    .bind(id)
    .first<{
      payment_status: PaymentStatus;
      full_name: string;
      email: string;
      registration_code: string;
      package_key: ComboPackageKey;
    }>();
  if (!registration) throw new Error("The combo registration could not be found.");
  if (status === "approved" && registration.payment_status !== "verified") {
    throw new Error("Verify the eSewa payment before approving this combo registration.");
  }
  await database
    .prepare("UPDATE combo_registrations SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, new Date().toISOString(), id)
    .run();
  const notification = await sendRegistrationStatusEmail(
    {
      ...registration,
      event: comboPackageDefinitions[registration.package_key].name,
    },
    status,
  );
  return notification;
}

export async function updateStoredRegistrationStatus(
  database: D1Database,
  id: string,
  status: RegistrationStatus,
) {
  const registration = await database
    .prepare(
      "SELECT payment_status, full_name, email, registration_code, event FROM registrations WHERE id = ? LIMIT 1",
    )
    .bind(id)
    .first<{
      payment_status: PaymentStatus;
      full_name: string;
      email: string;
      registration_code: string;
      event: EventKey;
    }>();
  if (!registration) throw new Error("The registration could not be found.");
  if (status === "approved" && registration.payment_status !== "verified") {
    throw new Error("Verify the eSewa payment before approving this registration.");
  }
  await database
    .prepare("UPDATE registrations SET status = ?, updated_at = ? WHERE id = ?")
    .bind(status, new Date().toISOString(), id)
    .run();
  return sendRegistrationStatusEmail(registration, status);
}

export async function updateStoredPaymentStatus(
  database: D1Database,
  id: string,
  status: PaymentStatus,
) {
  const registration = await database
    .prepare("SELECT id FROM registrations WHERE id = ? LIMIT 1")
    .bind(id)
    .first<{ id: string }>();
  if (!registration) throw new Error("The registration could not be found.");
  const now = new Date().toISOString();
  await database
    .prepare(
      "UPDATE registrations SET payment_status = ?, payment_verified_at = ?, updated_at = ? WHERE id = ?",
    )
    .bind(status, status === "verified" ? now : null, now, id)
    .run();
}

export async function deleteStoredRegistration(database: D1Database, id: string) {
  const deleted = await database
    .prepare("DELETE FROM registrations WHERE id = ? RETURNING id")
    .bind(id)
    .first<{ id: string }>();
  if (!deleted) throw new Error("The registration could not be found or was already removed.");
}

export async function deleteStoredComboRegistration(database: D1Database, id: string) {
  const deleted = await database
    .prepare("DELETE FROM combo_registrations WHERE id = ? RETURNING id")
    .bind(id)
    .first<{ id: string }>();
  if (!deleted) throw new Error("The combo registration could not be found or was already removed.");
}

async function getStatusMailEnvironment() {
  const processLike = Reflect.get(globalThis, "process");
  const processEnv =
    processLike && typeof processLike === "object"
      ? (processLike as { env?: Record<string, string | undefined> }).env
      : undefined;
  return {
    apiKey: (await getAppEnvironmentValue("RESEND_API_KEY")) ?? processEnv?.["RESEND_API_KEY"],
    from:
      (await getAppEnvironmentValue("REGISTRATION_FROM_EMAIL")) ??
      processEnv?.["REGISTRATION_FROM_EMAIL"],
  };
}

async function sendRegistrationStatusEmail(
  registration: {
    full_name: string;
    email: string;
    registration_code: string;
    event: string;
  },
  status: RegistrationStatus,
) {
  const { apiKey, from } = await getStatusMailEnvironment();
  if (!apiKey || !from) {
    return {
      emailSent: false,
      emailError:
        "Status saved, but email is not configured. Set RESEND_API_KEY and REGISTRATION_FROM_EMAIL.",
    };
  }

  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
  const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[character]!;
    });
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [registration.email],
        subject: `IT JATRAA registration ${statusLabel}: ${registration.registration_code}`,
        html: `<p>Hello ${escapeHtml(registration.full_name)},</p><p>Your <strong>${escapeHtml(registration.event)}</strong> registration (${escapeHtml(registration.registration_code)}) is now <strong>${escapeHtml(statusLabel)}</strong>.</p><p>IT Jatraa Organizing Team</p>`,
      }),
    });
  } catch (error) {
    return {
      emailSent: false,
      emailError: `Status saved, but the status email could not be sent: ${error instanceof Error ? error.message : "network error"}`,
    };
  }
  if (!response.ok) {
    const details = (await response.text()).slice(0, 300);
    return {
      emailSent: false,
      emailError: `Status saved, but Resend rejected the email (${response.status}): ${details}`,
    };
  }
  return { emailSent: true };
}

export const lookupRegistrationsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
});

export const lookupRegistrations = createServerFn({ method: "POST" })
  .validator((input: unknown) => lookupRegistrationsSchema.parse(input))
  .handler(async ({ data }) => {
    const database = await requireAppDatabase();
    const [{ results }, { results: comboResults }] = await Promise.all([
      database
        .prepare(
          `SELECT registration_code, event, event_option, registration_fee, status, created_at
         FROM registrations
         WHERE lower(email) = lower(?)
         ORDER BY created_at DESC`,
        )
        .bind(data.email)
        .all<{
          registration_code: string;
          event: EventKey;
          event_option: string | null;
          registration_fee: number;
          status: RegistrationStatus;
          created_at: string;
        }>(),
      database
        .prepare(
          `SELECT registration_code, package_key, selected_competitions, discounted_price,
            status, created_at
           FROM combo_registrations WHERE lower(email) = lower(?) ORDER BY created_at DESC`,
        )
        .bind(data.email)
        .all<{
          registration_code: string;
          package_key: ComboPackageKey;
          selected_competitions: string;
          discounted_price: number;
          status: RegistrationStatus;
          created_at: string;
        }>(),
    ]);
    const eventRegistrations = results.map((registration) => ({
      type: "event" as const,
      ...registration,
    }));
    const comboEntries = comboResults.map((registration) => {
      let competitions: Array<{ event: EventKey; eventOption: string | null }>;
      try {
        competitions = JSON.parse(registration.selected_competitions);
      } catch (error) {
        throw new Error("A saved combo registration has invalid competition data.", {
          cause: error,
        });
      }
      if (!Array.isArray(competitions) || !competitions.every((item) => isEventKey(item?.event))) {
        throw new Error("A saved combo registration has invalid competition data.");
      }
      return {
        type: "combo" as const,
        registration_code: registration.registration_code,
        package_name: comboPackageDefinitions[registration.package_key].name,
        competitions,
        registration_fee: registration.discounted_price,
        status: registration.status,
        created_at: registration.created_at,
      };
    });
    return [...eventRegistrations, ...comboEntries].sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );
  });
