import { useMemo, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, CheckCircle2, ChevronRight, Download, LogOut, Search, Settings2, Users, X } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { getAdminDashboard, updateEventAvailability, updateRegistrationStatus, filterRegistrations } from "@/lib/admin.functions";
import type { AdminRegistration } from "@/lib/registrations.functions";
import { getEvent } from "@/lib/event-data";
import { registrationStatuses, type EventKey, type RegistrationStatus } from "@/lib/registration-schema";
import { registrationsToCsv, downloadCsv } from "@/lib/csv";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  loader: async () => {
    try { return { data: await getAdminDashboard(), forbidden: false }; }
    catch (error) {
      if (error instanceof Error && error.message.includes("Forbidden")) return { data: null, forbidden: true };
      throw error;
    }
  },
  head: () => ({ meta: [
    { title: "Registration Dashboard | TECHFEST 2083 Admin" },
    { name: "description", content: "Manage TECHFEST 2083 participant registrations and event availability." },
    { property: "og:title", content: "TECHFEST 2083 Registration Dashboard" },
    { property: "og:description", content: "Secure organizer registration management." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex,noarchive" },
  ] }),
  component: AdminPage,
});

function AdminPage() {
  const { data, forbidden } = Route.useLoaderData();
  const [search, setSearch] = useState("");
  const [event, setEvent] = useState("all");
  const [date, setDate] = useState("");
  const [selected, setSelected] = useState<AdminRegistration | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const updateStatus = useServerFn(updateRegistrationStatus);
  const updateAvailability = useServerFn(updateEventAvailability);

  const filtered = useMemo(() => filterRegistrations(data?.registrations ?? [], { search, event, date }), [data, search, event, date]);

  async function signOut() {
    await queryClient.cancelQueries(); queryClient.clear(); await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  async function changeStatus(id: string, status: RegistrationStatus) {
    setBusy(true);
    try { await updateStatus({ data: { id, status } }); toast.success("Registration status updated."); await router.invalidate(); setSelected(null); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Status update failed."); }
    finally { setBusy(false); }
  }

  async function toggleEvent(key: EventKey, isOpen: boolean) {
    setBusy(true);
    try { await updateAvailability({ data: { event: key, isOpen } }); toast.success(`${getEvent(key).title} registration ${isOpen ? "opened" : "closed"}.`); await router.invalidate(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Availability update failed."); }
    finally { setBusy(false); }
  }

  if (forbidden) return <main className="flex min-h-screen items-center justify-center px-4 pt-20"><div className="paper-panel max-w-lg p-10 text-center"><h1 className="font-display text-5xl font-black uppercase italic">Admin access required</h1><p className="mt-4 opacity-75">This account is signed in but does not have the admin role.</p><Button type="button" variant="ink" className="mt-7" onClick={signOut}><LogOut /> Sign out</Button></div></main>;

  const registrations = data?.registrations ?? [];
  return <main className="min-h-screen pb-20 pt-28"><div className="section-shell">
    <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="eyebrow">Organizer control room</p><h1 className="brush-title mt-4 text-6xl md:text-8xl">Registration <span className="text-primary">dashboard.</span></h1></div><Button type="button" variant="outline" onClick={signOut}><LogOut /> Sign out</Button></div>
    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="Total registrations" value={registrations.length} icon={Users} />
      {(["hackathon", "esports", "robo_battle"] as EventKey[]).map((key) => <StatCard key={key} label={getEvent(key).title} value={registrations.filter((item) => item.event === key).length} icon={CheckCircle2} />)}
    </div>

    <section className="mt-10 border bg-card p-5 md:p-7"><div className="flex items-center gap-3"><Settings2 className="text-primary" /><h2 className="font-display text-2xl font-black uppercase italic">Event registration availability</h2></div><div className="mt-5 grid gap-4 md:grid-cols-3">{data?.settings.map((setting) => <div key={setting.event} className="flex items-center justify-between gap-4 border bg-background p-4"><div><p className="font-display text-xl font-black uppercase italic">{getEvent(setting.event).title}</p><p className={cn("text-sm", setting.is_open ? "text-primary" : "text-muted-foreground")}>{setting.is_open ? "Registration open" : "Registration closed"}</p></div><Button type="button" size="sm" variant={setting.is_open ? "outline" : "hero"} disabled={busy} onClick={() => toggleEvent(setting.event, !setting.is_open)}>{setting.is_open ? "Close" : "Open"}</Button></div>)}</div></section>

    <section className="mt-10"><div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><p className="eyebrow">Participant records</p><h2 className="mt-2 font-display text-4xl font-black uppercase italic">All registrations</h2></div><Button type="button" variant="paper" onClick={() => downloadCsv(registrationsToCsv(filtered), `techfest-2083-registrations-${new Date().toISOString().slice(0, 10)}.csv`)} disabled={filtered.length === 0}><Download /> Export {filtered.length} to CSV</Button></div>
      <div className="mt-6 grid gap-3 border bg-card p-4 md:grid-cols-[1.4fr_0.8fr_0.8fr]"><label className="relative"><span className="sr-only">Search participants</span><Search className="absolute left-3 top-3.5 size-4 text-muted-foreground" /><Input value={search} onChange={(inputEvent) => setSearch(inputEvent.target.value)} placeholder="Search name, email, ID, school..." className="h-11 pl-10" /></label><label><span className="sr-only">Filter by event</span><select value={event} onChange={(inputEvent) => setEvent(inputEvent.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="all">All events</option><option value="hackathon">Hackathon</option><option value="esports">Esports</option><option value="robo_battle">Robo Battle</option></select></label><label><span className="sr-only">Filter by registration date</span><Input type="date" value={date} onChange={(inputEvent) => setDate(inputEvent.target.value)} className="h-11" /></label></div>
      <div className="mt-5 overflow-hidden border bg-card"><div className="hidden grid-cols-[1.2fr_1fr_0.8fr_0.7fr_0.6fr] gap-4 border-b bg-navy-deep px-5 py-4 font-display text-xs font-bold uppercase tracking-widest text-muted-foreground lg:grid"><span>Participant</span><span>Contact</span><span>Event</span><span>Registered</span><span>Status</span></div>{filtered.length === 0 ? <div className="p-12 text-center text-muted-foreground">No registrations match these filters.</div> : filtered.map((registration) => <button type="button" key={registration.id} onClick={() => setSelected(registration)} className="grid w-full gap-3 border-b px-5 py-5 text-left transition-colors last:border-b-0 hover:bg-muted/50 lg:grid-cols-[1.2fr_1fr_0.8fr_0.7fr_0.6fr] lg:items-center"><div><p className="font-display text-xl font-black uppercase italic">{registration.full_name}</p><p className="mt-1 text-xs text-primary">{registration.registration_code}</p></div><div className="text-sm text-muted-foreground"><p>{registration.email}</p><p className="mt-1">{registration.phone}</p></div><p className="font-display font-bold uppercase italic">{getEvent(registration.event).title}<span className="ml-2 text-xs font-normal normal-case text-muted-foreground">{registration.participation_type}</span></p><p className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays className="size-4" />{new Date(registration.created_at).toLocaleDateString()}</p><div className="flex items-center justify-between gap-2"><StatusBadge status={registration.status} /><ChevronRight className="size-4 text-muted-foreground" /></div></button>)}</div>
    </section>
  </div>

  <AnimatePresence>{selected && <motion.div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-deep/90 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}><motion.div role="dialog" aria-modal="true" aria-labelledby="registration-details" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} onClick={(clickEvent) => clickEvent.stopPropagation()} className="max-h-[90vh] w-full max-w-3xl overflow-y-auto border bg-card p-6 shadow-poster md:p-9"><div className="flex items-start justify-between gap-4"><div><p className="eyebrow">{selected.registration_code}</p><h2 id="registration-details" className="mt-2 font-display text-4xl font-black uppercase italic">{selected.full_name}</h2></div><button type="button" autoFocus onClick={() => setSelected(null)} className="flex size-10 items-center justify-center border" aria-label="Close participant details"><X /></button></div><div className="mt-7 grid gap-5 sm:grid-cols-2"><Detail label="Event" value={getEvent(selected.event).title} /><Detail label="Status" value={selected.status} /><Detail label="Email" value={selected.email} /><Detail label="Phone" value={selected.phone} /><Detail label="School / College" value={selected.school} /><Detail label="Grade / Level" value={selected.grade} /><Detail label="Address" value={selected.address} /><Detail label="Registered" value={new Date(selected.created_at).toLocaleString()} /><Detail label="Participation" value={selected.participation_type} />{selected.participation_type === "team" && <><Detail label="Team name" value={selected.team_name} /><Detail label="Team size" value={selected.team_size} /><Detail label="Leader name" value={selected.team_leader_name} /><Detail label="Leader email" value={selected.team_leader_email} /><Detail label="Leader phone" value={selected.team_leader_phone} /><Detail label="Other members" value={Array.isArray(selected.team_members) ? selected.team_members.join(", ") : "—"} /></>}<div className="sm:col-span-2"><Detail label="Previous experience" value={selected.experience || "Not provided"} /></div><div className="sm:col-span-2"><Detail label="Why participate?" value={selected.motivation || "Not provided"} /></div></div><label className="mt-8 block border-t pt-6"><span className="field-label">Update registration status</span><select disabled={busy} value={selected.status} onChange={(inputEvent) => changeStatus(selected.id, inputEvent.target.value as RegistrationStatus)} className="h-12 w-full rounded-md border border-input bg-background px-3">{registrationStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></label></motion.div></motion.div>}</AnimatePresence>
  </main>;
}

function StatCard({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Users }) {
  return <div className="border-l-4 border-primary bg-card p-5"><div className="flex items-center justify-between"><p className="font-display text-sm font-bold uppercase tracking-widest text-muted-foreground">{label}</p><Icon className="size-5 text-primary" /></div><p className="mt-3 font-display text-5xl font-black italic">{value}</p></div>;
}

function StatusBadge({ status }: { status: RegistrationStatus }) {
  return <span className={cn("inline-flex px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider", status === "confirmed" ? "bg-primary text-primary-foreground" : status === "rejected" ? "bg-destructive text-destructive-foreground" : "bg-muted text-foreground")}>{status}</span>;
}

function Detail({ label, value }: { label: string; value: unknown }) {
  return <div><p className="font-display text-xs font-bold uppercase tracking-widest text-muted-foreground">{label}</p><p className="mt-1 break-words font-medium">{String(value ?? "—")}</p></div>;
}
