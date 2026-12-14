import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { EventCard } from "@/components/event-card";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { useSiteContent } from "@/components/site-content-provider";

export const Route = createFileRoute("/events")({
  head: () => ({ meta: [
    { title: "Events | HACKATHON, FREE FIRE & ROBOTICS | IT JATRAA" },
    { name: "description", content: "Explore five IT JATRAA events: Hackathon, Free Fire, PUBG, individual E-Football, and Robotics." },
    { property: "og:title", content: "IT JATRAA Events" },
    { property: "og:description", content: "Choose your arena: code, compete, or build and battle." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: EventsPage,
});

function EventsPage() {
  const content = useSiteContent();
  return <main className="pt-20">
    <section className="section-shell py-20 md:py-28">
      <Reveal><p className="eyebrow">The main events</p><h1 className="brush-title mt-5 max-w-5xl text-7xl md:text-9xl">Pick your <span className="text-primary">battleground.</span></h1><p className="mt-7 max-w-2xl text-xl text-muted-foreground">Five challenges. Five different ways to prove what you can do.</p></Reveal>
      <div className="mt-14 grid gap-8 md:grid-cols-3">{content.events.map((event, index) => <EventCard key={event.key} event={event} index={index} />)}</div>
    </section>
    <section className="bg-primary py-16 text-primary-foreground"><div className="section-shell flex flex-col items-start justify-between gap-7 md:flex-row md:items-center"><div><p className="font-display text-4xl font-black uppercase italic md:text-5xl">Found your event?</p><p className="mt-2 text-lg opacity-80">Lock in your place for {content.brand.dateEnglish}.</p></div><Button asChild variant="ink" size="xl"><Link to="/register">Register now <ArrowRight /></Link></Button></div></section>
    <SiteFooter />
  </main>;
}
