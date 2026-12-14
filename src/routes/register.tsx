import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { RegistrationForm } from "@/components/registration-form";
import { SiteFooter } from "@/components/site-footer";
import { useSiteContent } from "@/components/site-content-provider";
import { getEventAvailability } from "@/lib/registrations.functions";
import { eventKeys } from "@/lib/registration-schema";

export const Route = createFileRoute("/register")({
  validateSearch: z.object({ event: z.enum(eventKeys).optional() }),
  loader: () => getEventAvailability(),
  head: () => ({ meta: [
    { title: "Register for IT JATRAA" },
    { name: "description", content: "Register as an individual or team for Hackathon, Free Fire, PUBG, eFootball, or Robotics at IT JATRAA." },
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
  return <main className="pt-20"><section className="section-shell py-14 md:py-20"><div className="mx-auto max-w-4xl"><div className="text-center"><p className="eyebrow">{content.brand.dateEnglish} | {content.brand.dateNepali}</p><h1 className="brush-title mt-5 text-6xl md:text-8xl">Enter the <span className="text-primary">showdown.</span></h1><p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">Your next big challenge starts here. Complete the four steps below.</p></div><RegistrationForm initialEvent={event} availability={availability} /></div></section><SiteFooter /></main>;
}
