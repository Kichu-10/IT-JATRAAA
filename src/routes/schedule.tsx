import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { schedule } from "@/lib/event-data";

export const Route = createFileRoute("/schedule")({
  head: () => ({ meta: [
    { title: "Event Schedule | Poush 09 & 10 | TECHFEST 2083" },
    { name: "description", content: "See the two-day TECHFEST 2083 event schedule for Poush 09 and 10. Exact timings will be announced by the organizers." },
    { property: "og:title", content: "TECHFEST 2083 Schedule" },
    { property: "og:description", content: "Two days of code, competition, and robotics on Poush 09 and 10." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SchedulePage,
});

function SchedulePage() {
  return <main className="pt-20">
    <section className="section-shell py-20 md:py-28">
      <Reveal><p className="eyebrow"><CalendarDays className="size-4" /> Poush 09 & 10 | पौष ०९ र १०</p><h1 className="brush-title mt-5 text-7xl md:text-9xl">Two days. <span className="text-primary">One showdown.</span></h1><p className="mt-7 max-w-2xl text-lg text-muted-foreground">The event lineup is set. Exact session times and formats will be added once confirmed by the organizers.</p></Reveal>
      <div className="mt-14 space-y-5">{schedule.map((item, index) => <Reveal key={`${item.day}-${item.event}`} delay={index * 0.06} className="grid gap-5 border-l-4 border-primary bg-card p-6 md:grid-cols-[0.65fr_1fr_1.3fr] md:items-center md:p-8"><div><p className="font-display text-3xl font-black uppercase italic text-primary">{item.day}</p><p className="mt-1 text-xl">{item.nepali}</p></div><h2 className="font-display text-3xl font-black uppercase italic">{item.event}</h2><p className="flex items-start gap-2 text-muted-foreground"><Clock3 className="mt-1 size-4 shrink-0" />{item.detail}</p></Reveal>)}</div>
      <div className="paper-panel mt-14 p-8 md:flex md:items-center md:justify-between md:gap-8"><div><h2 className="font-display text-3xl font-black uppercase italic">Don't miss your arena.</h2><p className="mt-2 opacity-75">Register now and watch this page for confirmed timings.</p></div><Button asChild variant="ink" size="xl" className="mt-6 md:mt-0"><Link to="/register">Register <ArrowRight /></Link></Button></div>
    </section><SiteFooter />
  </main>;
}
