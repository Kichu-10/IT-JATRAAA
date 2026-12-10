import { ChevronDown } from "lucide-react";

import type { EventRuleSection } from "@/lib/event-data";

export function EventRuleSections({
  sections,
  variant = "paper",
}: {
  sections: EventRuleSection[];
  variant?: "paper" | "dark";
}) {
  const styles = variant === "paper"
    ? {
        card: "border-paper-foreground/15 bg-white/60 hover:border-primary/60",
        number: "bg-paper-foreground/5 text-primary",
        eyebrow: "text-primary",
        title: "text-paper-foreground",
        rule: "text-paper-foreground/80",
      }
    : {
        card: "border-border bg-background/70 hover:border-primary/60",
        number: "bg-primary/10 text-primary",
        eyebrow: "text-primary",
        title: "text-foreground",
        rule: "text-muted-foreground",
      };

  return (
    <div className="mt-4 grid gap-3">
      {sections.map((section, index) => (
        <details
          key={section.title}
          open={index === 0}
          className={`group border p-4 transition-colors sm:p-5 ${styles.card}`}
        >
          <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
            <span className={`flex size-10 shrink-0 items-center justify-center font-display text-lg font-black ${styles.number}`}>
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block font-display text-[0.65rem] font-bold uppercase tracking-[0.18em] ${styles.eyebrow}`}>
                Rule set
              </span>
              <span className={`mt-0.5 block font-display text-lg font-black uppercase italic sm:text-xl ${styles.title}`}>
                {section.title}
              </span>
            </span>
            <ChevronDown aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-4 space-y-3 border-t border-current/10 pt-4">
            {section.rules.map((rule, ruleIndex) => (
              <li key={rule} className={`flex gap-3 text-sm leading-relaxed ${styles.rule}`}>
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center bg-primary/10 font-display text-xs font-black text-primary">
                  {ruleIndex + 1}
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
