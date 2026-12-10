import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Check, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { formatFee, type EventInfo } from "@/lib/event-data";
import type { EventKey } from "@/lib/registration-schema";
import { Button } from "@/components/ui/button";
import { PubgMatchPlan } from "@/components/pubg-match-plan";

export function EventCard({ event, index = 0 }: { event: EventInfo; index?: number }) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 35 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ delay: index * 0.1, duration: 0.5 }}
        whileHover={{ y: -8, rotate: index === 1 ? 0.5 : -0.5 }}
        className="group relative flex h-full flex-col border border-border bg-card p-4 shadow-poster"
      >
        <span className="absolute right-3 top-1 font-display text-6xl font-black italic text-primary/20">{event.number}</span>
        <div className="relative overflow-hidden bg-paper">
          <img src={event.image} alt={`${event.title} — ${event.tagline}`} className="aspect-[1.12] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        </div>
        <div className="flex flex-1 flex-col px-2 pb-2 pt-5">
          <p className="font-brush text-lg text-primary">{event.tagline}</p>
          <p className="mt-2 font-display text-xl font-black uppercase italic">{formatFee(event.fee)}</p>
          <p className="mt-3 flex-1 leading-relaxed text-muted-foreground">{event.description}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button type="button" variant="outline" onClick={() => setDetailsOpen(true)}>Learn more</Button>
            <Button asChild variant="hero"><Link to="/register" search={{ event: event.key as EventKey }}>Register <ArrowRight /></Link></Button>
          </div>
        </div>
      </motion.article>

      <AnimatePresence>
        {detailsOpen && (
          <motion.div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy-deep/90 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDetailsOpen(false)}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={`event-${event.key}`}
              initial={{ opacity: 0, scale: 0.94, rotate: -1 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="paper-panel max-h-[90vh] w-full max-w-2xl overflow-y-auto p-7 md:p-10"
              onClick={(clickEvent) => clickEvent.stopPropagation()}
            >
              <button type="button" autoFocus onClick={() => setDetailsOpen(false)} className="absolute right-5 top-5 flex size-10 items-center justify-center border border-paper-foreground/30" aria-label="Close event details"><X /></button>
              <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-primary">Event {event.number}</p>
              <h3 id={`event-${event.key}`} className="mt-2 font-display text-5xl font-black italic md:text-7xl">{event.title}</h3>
              <p className="mt-2 font-brush text-xl text-primary">{event.tagline}</p>
              <p className="mt-6 text-lg leading-relaxed">{event.description}</p>
              <p className="mt-5 inline-flex bg-primary px-4 py-2 font-display text-lg font-black uppercase italic text-primary-foreground">{formatFee(event.fee)}</p>
              <div className="mt-7 space-y-3">
                {event.highlights.map((highlight) => <p key={highlight} className="flex items-center gap-3 font-semibold"><Check className="size-5 shrink-0 text-primary" />{highlight}</p>)}
              </div>
              {event.options && <div className="mt-5 flex flex-wrap gap-2">{event.options.map((option) => <span key={option.value} className="border border-paper-foreground/30 px-3 py-1 font-display font-bold uppercase">{option.label}</span>)}</div>}
              {event.matchMaps && <PubgMatchPlan compact />}
              <p className="mt-7 flex items-start gap-2 border-t border-paper-foreground/20 pt-5 text-sm opacity-75"><CalendarDays className="mt-0.5 size-4 shrink-0" /> Poush 09–12. Exact session timings and event rules will be announced by the organizers.</p>
              <Button asChild variant="ink" size="xl" className="mt-7 w-full"><Link to="/register" search={{ event: event.key as EventKey }}>Register for {event.title} <ArrowRight /></Link></Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
