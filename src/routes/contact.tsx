import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Instagram, Mail, MessageSquareText } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { useSiteContent } from "@/components/site-content-provider";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [
    { title: "Contact IT Club of Orbit | IT JATRAA" },
    { name: "description", content: "Contact IT JATRAA through itcluboforbit2063@gmail.com or @itclubof_orbit on Instagram." },
    { property: "og:title", content: "Contact IT JATRAA" },
    { property: "og:description", content: "Questions about the showdown? Talk to IT Club of Orbit." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ContactPage,
});

function ContactPage() {
  const { brand } = useSiteContent();
  return <main className="pt-20"><section className="section-shell py-20 md:py-28"><Reveal><p className="eyebrow">Contact us</p><h1 className="brush-title mt-5 text-7xl md:text-9xl">Let's <span className="text-primary">talk tech.</span></h1><p className="mt-7 max-w-2xl text-xl text-muted-foreground">Questions about registration, events, or participation? The IT Club of Orbit team is your official point of contact.</p></Reveal><div className="mt-14 grid gap-7 md:grid-cols-2"><Reveal><a href={`mailto:${brand.contactEmail}`} className="group block bg-primary p-8 text-primary-foreground shadow-orange transition-transform hover:-translate-y-1 md:p-10"><Mail className="size-12" /><p className="mt-8 font-display text-sm font-bold uppercase tracking-[0.2em]">Email the organizers</p><p className="mt-3 break-all font-display text-2xl font-black italic md:text-4xl">{brand.contactEmail}</p><span className="mt-8 inline-flex items-center gap-2 font-display font-bold uppercase">Open email <ArrowRight /></span></a></Reveal><Reveal delay={0.1}><a href={brand.instagramUrl} target="_blank" rel="noreferrer" className="group block border bg-card p-8 transition-transform hover:-translate-y-1 md:p-10"><Instagram className="size-12 text-primary" /><p className="mt-8 font-display text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground">Follow the latest updates</p><p className="mt-3 font-display text-3xl font-black italic md:text-5xl">{brand.instagramHandle}</p><span className="mt-8 inline-flex items-center gap-2 font-display font-bold uppercase text-primary">Open Instagram <ArrowRight /></span></a></Reveal></div><Reveal className="paper-panel mt-14 p-8 text-center md:p-12"><MessageSquareText className="mx-auto size-10 text-primary" /><h2 className="mt-4 font-display text-4xl font-black uppercase italic">Ready when you are.</h2><p className="mx-auto mt-3 max-w-lg opacity-75">If you're ready to participate, the fastest next step is the registration form.</p><Button asChild variant="ink" size="xl" className="mt-6"><Link to="/register">Go to registration <ArrowRight /></Link></Button></Reveal></section><SiteFooter /></main>;
}
