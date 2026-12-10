import { Link } from "@tanstack/react-router";
import { Instagram, Mail } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t bg-navy-deep">
      <div className="section-shell grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <p className="font-display text-3xl font-black italic">IT JATRAA <span className="text-primary">2083</span></p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">Jointly presented by Orbit School & IT Club of Orbit. Organized with IT Club of Orbit.</p>
        </div>
        <div>
          <p className="eyebrow">Explore</p>
          <div className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
            <Link to="/events" className="hover:text-primary">Events</Link>
            <Link to="/schedule" className="hover:text-primary">Schedule</Link>
            <Link to="/register" className="hover:text-primary">Registration</Link>
          </div>
        </div>
        <div>
          <p className="eyebrow">Contact</p>
          <div className="mt-4 space-y-3 text-sm text-muted-foreground">
            <a href="mailto:itcluboforbit2063@gmail.com" className="flex items-center gap-2 break-all hover:text-primary"><Mail className="size-4 shrink-0" /> itcluboforbit2063@gmail.com</a>
            <a href="https://instagram.com/itclubof_orbit" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-primary"><Instagram className="size-4" /> @itclubof_orbit</a>
          </div>
        </div>
      </div>
      <div className="border-t py-5 text-center font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">Five arenas. Four days. One epic showdown.</div>
    </footer>
  );
}
