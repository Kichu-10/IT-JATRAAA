import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, Search } from "lucide-react";
import { z } from "zod";
import { RegistrationForm } from "@/components/registration-form";
import { SiteFooter } from "@/components/site-footer";
import { useSiteContent } from "@/components/site-content-provider";
import { getEventAvailability, lookupRegistrations } from "@/lib/registrations.functions";
import { eventKeys } from "@/lib/registration-schema";
import { formatEventOption, getEvent } from "@/lib/event-data";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/register")({
  validateSearch: z.object({ event: z.enum(eventKeys).optional() }),
  loader: () => getEventAvailability(),
  head: () => ({ meta: [
    { title: "Register for IT JATRAA" },
    { name: "description", content: "Register for Hackathon, Free Fire, PUBG, individual-only E-Football, or Robotics at IT JATRAA." },
    { property: "og:title", content: "Register for IT JATRAA" },
    { property: "og:description", content: "Choose your event and secure your place in the epic showdown." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: RegisterPage,
});

function RegisterPage() {
  const availability = Route.useLoaderData();
  const { event } = Route.useSearch();
  const content = useSiteContent();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [registrations, setRegistrations] = useState<Array<{
    registration_code: string;
    event: (typeof eventKeys)[number];
    event_option: string | null;
    registration_fee: number;
    status: "pending" | "approved" | "waitlisted" | "rejected";
    created_at: string;
  }> | null>(null);
  const lookup = useServerFn(lookupRegistrations);

  async function handleLookup(formEvent: FormEvent) {
    formEvent.preventDefault();
    setLoading(true);
    setError("");
    setRegistrations(null);
    try {
      setRegistrations(await lookup({ data: { email } }));
    } catch (lookupError) {
      setError(lookupError instanceof Error ? lookupError.message : "Could not find registrations.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="pt-20">
      <section className="section-shell py-14 md:py-20">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <p className="eyebrow">{content.brand.dateEnglish} | {content.brand.dateNepali}</p>
            <h1 className="brush-title mt-5 text-6xl md:text-8xl">Enter the <span className="text-primary">showdown.</span></h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">Your next big challenge starts here. Complete the steps below.</p>
          </div>
          <RegistrationForm initialEvent={event} availability={availability} />

          <section id="registration-status" className="paper-panel mt-10 p-6 md:p-9">
            <p className="eyebrow">Participant lookup</p>
            <h2 className="mt-2 font-display text-4xl font-black uppercase italic">My registered events</h2>
            <form onSubmit={handleLookup} className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Input
                type="email"
                required
                value={email}
                onChange={(inputEvent) => setEmail(inputEvent.target.value)}
                placeholder="Enter your registration email"
                className="h-12"
              />
              <Button type="submit" variant="hero" size="lg" disabled={loading}>
                {loading ? <LoaderCircle className="animate-spin" /> : <Search />}
                Check status
              </Button>
            </form>
            {error && <p role="alert" className="mt-4 border-l-4 border-destructive bg-destructive/10 p-3 text-sm">{error}</p>}
            {registrations && (
              <div className="mt-6 space-y-3">
                {registrations.length === 0 ? (
                  <p className="border p-5 text-sm text-muted-foreground">No registrations found for this email.</p>
                ) : registrations.map((registration) => (
                  <article key={registration.registration_code} className="grid gap-3 border p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                    <div>
                      <p className="font-display text-xl font-black uppercase italic">{getEvent(registration.event).title}</p>
                      {registration.event_option && <p className="text-xs text-muted-foreground">{formatEventOption(registration.event_option)}</p>}
                      <p className="mt-1 text-xs text-primary">{registration.registration_code}</p>
                    </div>
                    <p className="font-display font-bold">Rs. {registration.registration_fee.toLocaleString("en-IN")}</p>
                    <span className={`justify-self-start px-3 py-1 text-xs font-bold uppercase tracking-wider sm:justify-self-end ${
                      registration.status === "approved" ? "bg-primary text-primary-foreground"
                        : registration.status === "rejected" ? "bg-destructive text-destructive-foreground"
                          : "bg-muted text-foreground"
                    }`}>{registration.status}</span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
