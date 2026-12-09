import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { adminFiltersSchema, type AdminRegistration } from "@/lib/registrations.functions";
import { eventKeys, registrationStatuses, type EventKey } from "@/lib/registration-schema";

type AuthContext = {
  supabase: any;
  userId: string;
};

async function assertAdmin(context: AuthContext) {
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
    const [{ data: registrations, error }, { data: settings, error: settingsError }] =
      await Promise.all([
        context.supabase.from("registrations").select("*").order("created_at", { ascending: false }),
        context.supabase.from("event_settings").select("event, is_open").order("event"),
      ]);

    if (error || settingsError) throw new Error("Dashboard data could not be loaded.");
    return {
      registrations: (registrations ?? []) as AdminRegistration[],
      settings: (settings ?? []) as { event: EventKey; is_open: boolean }[],
    };
  });

export const updateRegistrationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      status: z.enum(registrationStatuses),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    const { error } = await context.supabase
      .from("registrations")
      .update({ status: data.status, updated_at: new Date().toISOString() })
      .eq("id", data.id);
    if (error) throw new Error("Registration status could not be updated.");
    return { success: true };
  });

export const updateEventAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ event: z.enum(eventKeys), isOpen: z.boolean() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    const { error } = await context.supabase
      .from("event_settings")
      .update({ is_open: data.isOpen, updated_at: new Date().toISOString() })
      .eq("event", data.event);
    if (error) throw new Error("Event availability could not be updated.");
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
      ![registration.full_name, registration.email, registration.registration_code, registration.school, registration.team_name ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(search)
    ) {
      return false;
    }
    return true;
  });
}
