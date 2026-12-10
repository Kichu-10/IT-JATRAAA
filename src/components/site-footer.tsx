import { Link } from "@tanstack/react-router";
import { Instagram, Mail } from "lucide-react";
import { ItJatraLogo } from "@/components/it-jatra-logo";
import { useSiteContent } from "@/components/site-content-provider";

export function SiteFooter() {
  const { brand } = useSiteContent();
  return (
    <footer className="dark-surface border-t bg-navy-deep">
      <div className="section-shell grid gap-10 py-12 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <ItJatraLogo className="h-20 w-56" alt="IT Jatraaa, Orbit College" />
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Jointly presented by Orbit School & IT Club of Orbit. Organized with IT Club of Orbit.
          </p>
        </div>
        <div>
          <p className="eyebrow">Explore</p>
          <div className="mt-4 flex flex-col gap-2 text-sm text-muted-foreground">
            <Link to="/events" className="hover:text-primary">
              Events
            </Link>
            <Link to="/schedule" className="hover:text-primary">
              Schedule
            </Link>
            <Link to="/register" className="hover:text-primary">
              Registration
            </Link>
          </div>
        </div>
        <div>
          <p className="eyebrow">Contact</p>
          <div className="mt-4 space-y-3 text-sm text-muted-foreground">
            <a
              href={`mailto:${brand.contactEmail}`}
              className="flex items-center gap-2 break-all hover:text-primary"
            >
              <Mail className="size-4 shrink-0" /> {brand.contactEmail}
            </a>
            <a
              href={brand.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 hover:text-primary"
            >
              <Instagram className="size-4" /> {brand.instagramHandle}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t py-5 text-center font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
        {brand.tagline}
      </div>
    </footer>
  );
}
