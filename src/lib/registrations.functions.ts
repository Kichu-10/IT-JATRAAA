import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";
import { registrationSchema, splitTeamMemberNames, type EventKey } from "@/lib/registration-schema";

export const getEventAvailability = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const supabase = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });

  const { data, error } = await supabase.from("event_settings").select("event, is_open");
  if (error) throw new Error("Event availability could not be loaded. Please try again.");
  return data as { event: EventKey; is_open: boolean }[];
});

export const submitRegistration = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => registrationSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: eventSetting, error: eventError } = await supabaseAdmin
      .from("event_settings")
      .select("is_open")
      .eq("event", data.event)
      .single();

    if (eventError || !eventSetting) {
      throw new Error("We could not verify event availability. Please try again.");
    }
    if (!eventSetting.is_open) {
      throw new Error("Registration for this event is currently closed.");
    }

    const isTeam = data.participationType === "team";
    const payload = {
      full_name: data.fullName,
      email: data.email,
      phone: data.phone,
      school: data.school,
      grade: data.grade,
      address: data.address,
      event: data.event,
      participation_type: data.participationType,
      team_name: isTeam ? data.teamName!.trim() : null,
      team_size: isTeam ? data.teamSize : 1,
      team_leader_name: isTeam ? data.teamLeaderName!.trim() : null,
      team_leader_email: isTeam ? data.teamLeaderEmail!.trim().toLowerCase() : null,
      team_leader_phone: isTeam ? data.teamLeaderPhone!.trim() : null,
      team_members: isTeam ? splitTeamMemberNames(data.teamMemberNames ?? "") : [],
      experience: data.experience?.trim() || null,
      motivation: data.motivation?.trim() || null,
    };

    const { data: registration, error } = await supabaseAdmin
      .from("registrations")
      .insert(payload)
      .select("registration_code, event, full_name")
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new Error("This email is already registered for the selected event.");
      }
      throw new Error("Your registration could not be saved. Please review your details and try again.");
    }

    return {
      registrationCode: registration.registration_code,
      event: registration.event as EventKey,
      fullName: registration.full_name,
    };
  });

export const adminFiltersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  event: z.enum(["all", "hackathon", "esports", "robo_battle"]).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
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
  participation_type: "individual" | "team";
  team_name: string | null;
  team_size: number;
  team_leader_name: string | null;
  team_leader_email: string | null;
  team_leader_phone: string | null;
  team_members: string[];
  experience: string | null;
  motivation: string | null;
  status: "pending" | "confirmed" | "waitlisted" | "rejected";
  created_at: string;
  updated_at: string;
};
