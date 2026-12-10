import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ArrowDownRight, ArrowRight, Bot, CalendarDays, Code2, Gamepad2, Instagram, Mail, Mountain, Trophy, Users, Zap } from "lucide-react";

import { EventPosterVisual } from "@/components/event-poster-visual";
import { ItJatraLogo } from "@/components/it-jatra-logo";
import { Button } from "@/components/ui/button";
import { EventCard } from "@/components/event-card";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { useSiteContent } from "@/components/site-content-provider";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "IT JATRAA | 5 Arenas. 4 Days. 1 Epic Showdown." },
      { name: "description", content: "Join Hackathon, Free Fire, PUBG, eFootball, and Robotics at IT JATRAA, presented by Orbit School and IT Club of Orbit on Poush 09–12." },
      { property: "og:title", content: "IT JATRAA — 5 Arenas. 4 Days. 1 Epic Showdown." },
      { property: "og:description", content: "Code, compete, build, and battle. Register for IT JATRAA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const content = useSiteContent();
  return (
    <main className="overflow-hidden pt-20">
      <section className="relative min-h-[calc(100vh-5rem)] overflow-hidden border-b grunge-scratch">
        <div className="mountain-line pointer-events-none absolute inset-x-0 bottom-0 h-56 opacity-50" />
        <Code2 className="float-slow pointer-events-none absolute left-[4%] top-[18%] size-16 rotate-[-15deg] text-primary/25 md:size-24" />
        <Gamepad2 className="float-slow pointer-events-none absolute bottom-[12%] left-[42%] size-20 rotate-12 text-foreground/10" />
        <div className="section-shell relative grid min-h-[calc(100vh-5rem)] items-center gap-10 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:py-10">
          <div className="relative z-10">
            <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.65 }}>
              <p className="eyebrow"><Zap className="size-4" fill="currentColor" /> Orbit School × IT Club of Orbit</p>
              <h1 className="brush-title mt-7 text-[clamp(5rem,12vw,10.5rem)]">{content.brand.title}</h1>
              <p className="-mt-2 font-brush text-[clamp(4.5rem,11vw,9.5rem)] leading-none text-primary drop-shadow-[5px_7px_0_var(--navy-deep)]">{content.brand.year}</p>
              <div className="tape-strip mt-7 inline-block -rotate-1 px-6 py-4 font-display text-xl font-black uppercase italic tracking-wide shadow-orange sm:text-2xl md:px-9">
                {content.brand.tagline}
              </div>
              <p className="mt-7 flex flex-wrap items-center gap-3 font-display text-xl font-bold uppercase italic tracking-wider md:text-2xl">
                <CalendarDays className="text-primary" /> {content.brand.dateEnglish} <span className="text-primary">|</span> {content.brand.dateNepali}
              </p>
              <div className="mt-9 flex flex-col gap-4 sm:flex-row">
                <Button asChild variant="hero" size="xl"><Link to="/register">Register now <ArrowRight /></Link></Button>
                <Button asChild variant="paper" size="xl"><Link to="/events">Explore events <ArrowDownRight /></Link></Button>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.85, rotate: 7 }}
            animate={{ opacity: 1, scale: 1, rotate: 2.5 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="relative mx-auto w-full max-w-[29rem] lg:max-w-none"
          >
            <EventPosterVisual />
            <div className="absolute -bottom-5 -left-5 -rotate-6 bg-paper px-5 py-3 font-brush text-paper-foreground shadow-poster">Be part of the team!</div>
          </motion.div>
        </div>
      </section>

      <section id="events" className="section-shell py-24 md:py-32">
        <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div><p className="eyebrow">Choose your arena</p><h2 className="brush-title mt-4 text-6xl md:text-8xl">Five ways to <span className="text-primary">show up.</span></h2></div>
          <p className="max-w-sm text-lg text-muted-foreground">Four days. Five arenas. Pick the challenge that matches your kind of brilliant.</p>
        </Reveal>
        <div className="mt-12 grid gap-7 md:grid-cols-3">
          {content.events.map((event, index) => <EventCard key={event.key} event={event} index={index} />)}
        </div>
      </section>

      <section className="relative bg-paper py-24 text-paper-foreground md:py-32">
        <div className="section-shell grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow">Behind the showdown</p>
            <h2 className="mt-4 font-display text-6xl font-black uppercase italic leading-[0.9] md:text-8xl">Built by minds who <span className="text-primary">make things.</span></h2>
            <p className="mt-7 max-w-xl text-lg leading-relaxed opacity-80">IT JATRAA brings students, creators, gamers, and engineers together for four days of practical challenges, fearless ideas, and friendly competition.</p>
            <Button asChild variant="ink" size="xl" className="mt-8"><Link to="/about">Meet the organizers <ArrowRight /></Link></Button>
          </Reveal>
          <Reveal delay={0.15} className="rotate-1 bg-background p-5 shadow-poster">
            <ItJatraLogo className="aspect-[3/1] w-full" alt="IT Jatraaa, Orbit College" />
            <p className="mt-4 text-center font-display text-sm font-bold uppercase tracking-widest text-foreground">Jointly presented by Orbit School & IT Club of Orbit</p>
          </Reveal>
        </div>
      </section>

      <section className="section-shell py-24 md:py-32">
        <Reveal><p className="eyebrow">Mark your calendar</p><h2 className="brush-title mt-4 text-6xl md:text-8xl">Four days. <span className="text-primary">All in.</span></h2></Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {content.schedule.map((item, index) => (
            <Reveal key={`${item.day}-${item.event}`} delay={index * 0.05} className="group border-l-4 border-primary bg-card p-6 transition-transform hover:translate-x-1">
              <div className="flex items-center justify-between gap-4"><p className="font-display text-xl font-black uppercase italic text-primary">{item.day} <span className="text-foreground">| {item.nepali}</span></p><CalendarDays className="text-muted-foreground" /></div>
              <h3 className="mt-5 font-display text-3xl font-black uppercase italic">{item.event}</h3>
              <p className="mt-2 text-muted-foreground">{item.detail}</p>
            </Reveal>
          ))}
        </div>
        <Button asChild variant="outline" size="lg" className="mt-8"><Link to="/schedule">View full schedule <ArrowRight /></Link></Button>
      </section>

      <section className="border-y bg-navy-deep py-20 text-paper">
        <div className="section-shell">
          <Reveal className="text-center"><p className="eyebrow">Why participate?</p><h2 className="brush-title mt-4 text-5xl md:text-7xl">Your skills deserve a <span className="text-primary">spotlight.</span></h2></Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Code2, title: "Showcase", text: "Put your technical skills into practice." },
              { icon: Users, title: "Team up", text: "Experience teamwork and competition." },
              { icon: Mountain, title: "Connect", text: "Meet other technology enthusiasts." },
              { icon: Trophy, title: "Level up", text: "Learn through practical challenges." },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 0.08} className="border bg-background p-6 text-center text-foreground">
                <item.icon className="mx-auto size-10 text-primary" /><h3 className="mt-4 font-display text-2xl font-black uppercase italic">{item.title}</h3><p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell py-24 text-center md:py-32">
        <Reveal>
          <Bot className="mx-auto size-14 text-primary" />
          <h2 className="brush-title mx-auto mt-6 max-w-4xl text-6xl md:text-8xl">Ready to enter the <span className="text-primary">showdown?</span></h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">Choose your event, bring your ideas, and make IT JATRAA yours.</p>
          <Button asChild variant="hero" size="xl" className="mt-8"><Link to="/register">Start your registration <ArrowRight /></Link></Button>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 text-sm text-muted-foreground sm:flex-row sm:gap-8">
            <a href={`mailto:${content.brand.contactEmail}`} className="flex items-center gap-2 hover:text-primary"><Mail className="size-4" /> {content.brand.contactEmail}</a>
            <a href={content.brand.instagramUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-primary"><Instagram className="size-4" /> {content.brand.instagramHandle}</a>
          </div>
        </Reveal>
      </section>
      <SiteFooter />
    </main>
  );
}
