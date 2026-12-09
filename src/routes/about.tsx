import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Code2, Gamepad2, Lightbulb, Users } from "lucide-react";
import posterAsset from "@/assets/techfest-poster.jpg.asset.json";
import organizerLogos from "@/assets/organizer-logos.png.asset.json";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [
    { title: "About TECHFEST 2083 & Our Organizers" },
    { name: "description", content: "Learn about TECHFEST 2083 and organizers Om Shanti Academy, Orbit School, Star Club, and IT Club of Orbit." },
    { property: "og:title", content: "About TECHFEST 2083" },
    { property: "og:description", content: "Two days of practical challenges, fearless ideas, and friendly competition." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AboutPage,
});

function AboutPage() {
  return <main className="pt-20">
    <section className="section-shell grid items-center gap-14 py-20 md:py-28 lg:grid-cols-[1.1fr_0.9fr]">
      <Reveal><p className="eyebrow">About the fest</p><h1 className="brush-title mt-5 text-7xl md:text-9xl">Where ideas get <span className="text-primary">loud.</span></h1><p className="mt-7 text-xl leading-relaxed text-muted-foreground">TECHFEST 2083 is a celebration of technology, creativity, and competition—built for students who want to move beyond theory and make something real.</p><p className="mt-4 text-lg leading-relaxed text-muted-foreground">Across HACKATHON, ESPORTS, and ROBO BATTLE, participants can showcase their skills, learn through practical challenges, and connect with a community of technology enthusiasts.</p></Reveal>
      <Reveal delay={0.1} className="mx-auto max-w-md rotate-2"><img src={posterAsset.url} alt="Official TECHFEST 2083 poster" className="w-full shadow-poster" /></Reveal>
    </section>
    <section className="bg-paper py-20 text-paper-foreground"><div className="section-shell"><Reveal className="text-center"><p className="eyebrow">Our organizers</p><h2 className="mt-4 font-display text-5xl font-black uppercase italic md:text-7xl">The team behind the event</h2></Reveal><Reveal className="mx-auto mt-10 max-w-4xl"><img src={organizerLogos.url} alt="Official logos for Om Shanti Academy, Star Club, Orbit School, and IT Club of Orbit" className="w-full" /></Reveal><div className="mx-auto mt-10 grid max-w-5xl gap-5 sm:grid-cols-2">{[
      { icon: Lightbulb, name: "Om Shanti Academy", text: "Joint presenter, with Star Club supporting science, technology, and robotics." },
      { icon: Users, name: "Orbit School", text: "Joint presenter, helping bring the student technology community together." },
      { icon: Code2, name: "Star Club", text: "Science, technology, and robotics community of Om Shanti Academy." },
      { icon: Gamepad2, name: "IT Club of Orbit", text: "Event organizer and official point of contact for TECHFEST 2083." },
    ].map((org) => <div key={org.name} className="border border-paper-foreground/20 p-6"><org.icon className="size-7 text-primary" /><h3 className="mt-4 font-display text-2xl font-black uppercase italic">{org.name}</h3><p className="mt-2 opacity-75">{org.text}</p></div>)}</div></div></section>
    <section className="section-shell py-20 text-center"><Reveal><h2 className="brush-title text-5xl md:text-7xl">Be part of the team <span className="text-primary">behind the event.</span></h2><Button asChild variant="hero" size="xl" className="mt-8"><Link to="/register">Join TECHFEST <ArrowRight /></Link></Button></Reveal></section>
    <SiteFooter />
  </main>;
}
