import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Gamepad2, Users } from "lucide-react";
import { EventPosterVisual } from "@/components/event-poster-visual";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { useSiteContent } from "@/components/site-content-provider";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About IT JATRAA & Our Organizers" },
      {
        name: "description",
        content:
          "Learn about IT JATRAA, presented by Orbit School and IT Club of Orbit, on Poush 09–12.",
      },
      { property: "og:title", content: "About IT JATRAA" },
      {
        property: "og:description",
        content: "Four days of practical challenges, fearless ideas, gaming, and robotics.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const content = useSiteContent();
  const organizerRoles = [
    {
      title: "President",
      people: [
        {
          name: content.organizers.president,
          photoUrl: content.organizers.presidentPhotoUrl,
        },
      ],
    },
    {
      title: "Vice-president",
      people: [
        {
          name: content.organizers.vicePresident,
          photoUrl: content.organizers.vicePresidentPhotoUrl,
        },
      ],
    },
    { title: "Event coordinators", people: content.organizers.eventCoordinators },
    {
      title: "Treasurer",
      people: [
        {
          name: content.organizers.treasurer,
          photoUrl: content.organizers.treasurerPhotoUrl,
        },
      ],
    },
    {
      title: "Volunteer head",
      people: [
        {
          name: content.organizers.volunteerHead,
          photoUrl: content.organizers.volunteerHeadPhotoUrl,
        },
      ],
    },
  ];

  return (
    <main className="pt-20">
      <section className="section-shell grid items-center gap-14 py-20 md:py-28 lg:grid-cols-[1.1fr_0.9fr]">
        <Reveal>
          <p className="eyebrow">About the fest</p>
          <h1 className="brush-title mt-5 text-7xl md:text-9xl">
            Where ideas get <span className="text-primary">loud.</span>
          </h1>
          <p className="mt-7 text-xl leading-relaxed text-muted-foreground">
            IT JATRAA is a celebration of technology, creativity, and competition—built for students
            who want to move beyond theory and make something real.
          </p>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Across Hackathon, Free Fire, PUBG, eFootball, and Robotics—with Robo Battle and Robo
            Race formats—participants can showcase their skills, learn through practical challenges,
            and connect with a community of technology enthusiasts.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <EventPosterVisual />
        </Reveal>
      </section>
      <section className="bg-paper py-20 text-paper-foreground">
        <div className="section-shell">
          <Reveal className="text-center">
            <p className="eyebrow">Our organizers</p>
            <h2 className="mt-4 font-display text-5xl font-black uppercase italic md:text-7xl">
              The team behind the event
            </h2>
          </Reveal>
          <div className="mx-auto mt-10 grid max-w-3xl gap-5 sm:grid-cols-2">
            {[
              {
                icon: Users,
                name: "Orbit School",
                text: "Event presenter, bringing the student technology community together for four days of competition.",
              },
              {
                icon: Gamepad2,
                name: "IT Club of Orbit",
                text: "Event presenter, organizer, and official point of contact for IT JATRAA.",
              },
            ].map((org) => (
              <div key={org.name} className="border border-paper-foreground/20 p-6">
                <org.icon className="size-7 text-primary" />
                <h3 className="mt-4 font-display text-2xl font-black uppercase italic">
                  {org.name}
                </h3>
                <p className="mt-2 opacity-75">{org.text}</p>
              </div>
            ))}
          </div>
          <Reveal className="mt-16 text-center">
            <p className="eyebrow">Organizing committee</p>
            <h3 className="mt-3 font-display text-3xl font-black uppercase italic md:text-4xl">
              Meet the people making it happen
            </h3>
          </Reveal>
          <div className="mx-auto mt-8 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {organizerRoles.map((role) => (
              <div key={role.title} className="border border-paper-foreground/20 bg-white/70 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                  {role.title}
                </p>
                <div className="mt-3 space-y-3">
                  {role.people.map((person) => (
                    <div key={person.name} className="flex items-center gap-3">
                      {person.photoUrl && (
                        <img
                          src={person.photoUrl}
                          alt={`Photo of ${person.name}`}
                          className="size-20 shrink-0 rounded-full border-4 border-primary/20 object-cover object-center"
                        />
                      )}
                      <p className="font-display text-lg font-bold">{person.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section-shell py-20 text-center">
        <Reveal>
          <h2 className="brush-title text-5xl md:text-7xl">
            Be part of the team <span className="text-primary">behind the event.</span>
          </h2>
          <Button asChild variant="hero" size="xl" className="mt-8">
            <Link to="/register">
              Join IT JATRAA <ArrowRight />
            </Link>
          </Button>
        </Reveal>
      </section>
      <SiteFooter />
    </main>
  );
}
