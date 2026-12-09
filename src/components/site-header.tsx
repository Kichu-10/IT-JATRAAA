import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/", label: "Home" },
  { to: "/events", label: "Events" },
  { to: "/schedule", label: "Schedule" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b bg-background/95">
      <div className="section-shell flex h-20 items-center justify-between gap-5">
        <Link to="/" className="group flex items-center gap-2" aria-label="TECHFEST 2083 home">
          <span className="flex size-9 rotate-[-5deg] items-center justify-center bg-primary text-primary-foreground transition-transform group-hover:rotate-3">
            <Zap className="size-5" fill="currentColor" />
          </span>
          <span className="font-display text-2xl font-black italic tracking-tight">TECHFEST <span className="text-primary">2083</span></span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              activeProps={{ className: "text-primary" }}
              className="font-display text-sm font-bold uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link to="/auth" className="text-sm font-semibold text-muted-foreground hover:text-foreground">Admin portal</Link>
          <Button asChild variant="hero" size="lg"><Link to="/register">Register now</Link></Button>
        </div>

        <button
          type="button"
          className="flex size-11 items-center justify-center border border-border text-foreground lg:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={open ? "Close navigation" : "Open navigation"}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t bg-background lg:hidden"
            aria-label="Mobile navigation"
          >
            <div className="section-shell flex flex-col gap-1 py-5">
              {navItems.map((item) => (
                <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className="border-b py-3 font-display text-xl font-bold uppercase italic">
                  {item.label}
                </Link>
              ))}
              <Link to="/auth" onClick={() => setOpen(false)} className="py-3 font-display text-xl font-bold uppercase italic">Admin portal</Link>
              <Button asChild variant="hero" size="xl" className="mt-3"><Link to="/register" onClick={() => setOpen(false)}>Register now</Link></Button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
