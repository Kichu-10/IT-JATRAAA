import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  adminFiltersSchema,
  deleteStoredComboRegistration,
  deleteStoredRegistration,
  getStoredComboPaymentProof,
  getStoredComboTeamLogo,
  getStoredPaymentProof,
  getStoredTeamLogo,
  listStoredComboRegistrations,
  listStoredRegistrations,
  readComboPriceSettings,
  updateStoredComboPaymentStatus,
  updateStoredComboRegistrationStatus,
  updateStoredPaymentStatus,
  updateStoredRegistrationStatus,
  updateStoredPaymentStatusSchema,
  updateStoredRegistrationStatusSchema,
  type AdminRegistration,
} from "@/lib/registrations.functions";
import { comboPackageKeys, comboPriceSettingsSchema } from "@/lib/combo-packages";
import { eventKeys, type EventKey } from "@/lib/registration-schema";
import { requireAppDatabase } from "@/lib/cloudflare-env";
import { readSiteContent } from "@/lib/site-content-database";

export type AuthContext = {
  supabase: SupabaseClient<Database>;
  userId: string;
};

export async function assertAdmin(context: AuthContext) {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || !isAdmin) throw new Error("Forbidden: admin access is required.");
}

export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context as AuthContext);
    const database = await requireAppDatabase();
    const [
      { content, updatedAt },
      registrations,
      comboRegistrations,
      comboSettings,
      { results: settingRows },
    ] = await Promise.all([
      readSiteContent(database),
      listStoredRegistrations(database),
      listStoredComboRegistrations(database),
      readComboPriceSettings(database),
      database.prepare("SELECT event, is_open FROM event_settings ORDER BY event").all<{
        event: EventKey;
        is_open: number;
      }>(),
    ]);
    return {
      registrations: registrations as AdminRegistration[],
      comboRegistrations,
      comboSettings,
      settings: settingRows.map((setting) => ({
        event: setting.event,
        is_open: setting.is_open === 1,
      })),
      siteContent: content,
      siteContentUpdatedAt: updatedAt,
    };
  });

export const updateComboPackageSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => comboPriceSettingsSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    const database = await requireAppDatabase();
    for (const packageKey of comboPackageKeys) {
      const discountedPrice =
        packageKey === "tech" ? data.tech.discountedPrice : packageKey === "gaming" ? 2000 : 5800;
      const enabled = data[packageKey].enabled;
      await database
        .prepare(
          "UPDATE combo_package_settings SET is_enabled = ?, discounted_price = ? WHERE package_key = ?",
        )
        .bind(enabled ? 1 : 0, discountedPrice, packageKey)
        .run();
    }
    const savedSettings = await readComboPriceSettings(database);
    if (JSON.stringify(savedSettings) !== JSON.stringify(data)) {
      throw new Error("Combo package settings could not be verified after saving.");
    }
    return { success: true };
  });

export const updateRegistrationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => updateStoredRegistrationStatusSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    const notification = await updateStoredRegistrationStatus(
      await requireAppDatabase(),
      data.id,
      data.status,
    );
    return { success: true, ...notification };
  });

export const deleteRegistration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    await deleteStoredRegistration(await requireAppDatabase(), data.id);
    return { success: true };
  });

export const deleteComboRegistration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    await deleteStoredComboRegistration(await requireAppDatabase(), data.id);
    return { success: true };
  });

export const updateComboRegistrationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => updateStoredRegistrationStatusSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    const notification = await updateStoredComboRegistrationStatus(
      await requireAppDatabase(),
      data.id,
      data.status,
    );
    return { success: true, ...notification };
  });

export const updateRegistrationPaymentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => updateStoredPaymentStatusSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    await updateStoredPaymentStatus(await requireAppDatabase(), data.id, data.status);
    return { success: true };
  });

export const updateComboRegistrationPaymentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => updateStoredPaymentStatusSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    await updateStoredComboPaymentStatus(await requireAppDatabase(), data.id, data.status);
    return { success: true };
  });

export const getRegistrationPaymentProof = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    return { dataUrl: await getStoredPaymentProof(await requireAppDatabase(), data.id) };
  });

export const getRegistrationTeamLogo = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    return { dataUrl: await getStoredTeamLogo(await requireAppDatabase(), data.id) };
  });

export const getComboRegistrationPaymentProof = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    return { dataUrl: await getStoredComboPaymentProof(await requireAppDatabase(), data.id) };
  });

export const getComboRegistrationTeamLogo = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    return { dataUrl: await getStoredComboTeamLogo(await requireAppDatabase(), data.id) };
  });

export const updateEventAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z.object({ event: z.enum(eventKeys), isOpen: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    const database = await requireAppDatabase();
    const setting = await database
      .prepare("SELECT event FROM event_settings WHERE event = ? LIMIT 1")
      .bind(data.event)
      .first<{ event: EventKey }>();
    if (!setting) throw new Error("Event availability could not be updated.");
    await database
      .prepare("UPDATE event_settings SET is_open = ?, updated_at = ? WHERE event = ?")
      .bind(data.isOpen ? 1 : 0, new Date().toISOString(), data.event)
      .run();
    return { success: true };
  });

export function filterRegistrations(
  registrations: AdminRegistration[],
  filters: { search?: string; event?: string; date?: string },
) {
  const parsed = adminFiltersSchema.parse(filters);
  const search = parsed.search?.toLowerCase() ?? "";
  return registrations.filter((registration) => {
    if (parsed.event && parsed.event !== "all" && registration.event !== parsed.event) return false;
    if (parsed.date && !registration.created_at.startsWith(parsed.date)) return false;
    if (
      search &&
      ![
        registration.full_name,
        registration.email,
        registration.registration_code,
        registration.school,
        registration.team_name ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(search)
    ) {
      return false;
    }
    return true;
  });
}
