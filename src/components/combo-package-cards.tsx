import { Link } from "@tanstack/react-router";
import { Bot, Check, Code2, Flame, Gamepad2, Trophy, Users, Zap } from "lucide-react";

import {
  comboPackageDefinitions,
  getComboPricing,
  type ComboPriceSettings,
} from "@/lib/combo-packages";
import { Button } from "@/components/ui/button";
import type { EventKey } from "@/lib/registration-schema";

const eventIcons = {
  freefire: Flame,
  pubg: Gamepad2,
  efootball: Trophy,
  robotics: Bot,
  hackathon: Code2,
} as const;

const eventNames = {
  freefire: "Free Fire",
  pubg: "PUBG Mobile",
  efootball: "E-Football",
  robotics: "Robotics",
  hackathon: "Hackathon",
} as const;

export function ComboPackageCards({
  settings,
  availability,
}: {
  settings: ComboPriceSettings;
  availability: Array<{ event: EventKey; is_open: boolean }>;
}) {
  return (
    <section className="mt-12" aria-labelledby="combo-packages-heading">
      <div className="text-center">
        <p className="eyebrow">
          <Zap className="mr-2 inline size-4" /> Squad up and save
        </p>
        <h2 id="combo-packages-heading" className="brush-title mt-3 text-5xl md:text-7xl">
          CHOOSE YOUR COMBO PACKAGE
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          Enter multiple arenas with one package registration and one payment.
        </p>
      </div>
      <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-3">
        {(Object.keys(comboPackageDefinitions) as Array<keyof typeof comboPackageDefinitions>).map(
          (key) => {
            const definition = comboPackageDefinitions[key];
            const pricing = getComboPricing(key, settings);
            const eventsOpen = definition.events.every(
              (event) => availability.find((item) => item.event === event)?.is_open ?? true,
            );
            const enabled = settings[key].enabled && eventsOpen;
            const isPremium = key === "all_in_one";
            return (
              <article
                key={key}
                className={`relative flex flex-col border bg-card p-6 shadow-poster transition duration-300 hover:-translate-y-1 hover:shadow-orange ${
                  isPremium
                    ? "border-primary ring-2 ring-primary/60 lg:scale-[1.03]"
                    : "border-border"
                }`}
              >
                {isPremium && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap bg-primary px-4 py-1 font-display text-xs font-black uppercase tracking-widest text-primary-foreground">
                    Best value · Premium
                  </span>
                )}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">
                      {key === "gaming"
                        ? "Level up"
                        : key === "tech"
                          ? "Build & create"
                          : "The full arena"}
                    </p>
                    <h3 className="mt-2 font-display text-3xl font-black uppercase italic">
                      {definition.name}
                    </h3>
                  </div>
                  {key === "gaming" ? (
                    <Gamepad2 className="size-8 text-primary" />
                  ) : key === "tech" ? (
                    <Bot className="size-8 text-primary" />
                  ) : (
                    <Trophy className="size-8 text-primary" />
                  )}
                </div>
                <ul className="mt-6 flex-1 space-y-3 border-y py-5">
                  {definition.events.map((event) => {
                    const Icon = eventIcons[event];
                    return (
                      <li key={event} className="flex items-center gap-3 text-sm font-medium">
                        <Icon className="size-5 shrink-0 text-primary" />
                        {eventNames[event]}
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-5">
                  <p className="text-sm text-muted-foreground">
                    Original price{" "}
                    <span className="ml-1 font-semibold line-through decoration-destructive decoration-2">
                      NPR {pricing.originalPrice.toLocaleString("en-IN")}
                    </span>
                  </p>
                  <p className="mt-1 font-display text-4xl font-black text-primary">
                    NPR {pricing.discountedPrice.toLocaleString("en-IN")}
                  </p>
                  {key === "tech" && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Administrator-selected price
                    </p>
                  )}
                  <p className="mt-3 inline-flex items-center gap-2 bg-primary/10 px-3 py-2 text-sm font-bold text-primary">
                    <Check className="size-4" />
                    Save NPR {pricing.savings.toLocaleString("en-IN")}
                  </p>
                </div>
                <Button
                  asChild={enabled}
                  type={enabled ? undefined : "button"}
                  variant={isPremium ? "hero" : "ink"}
                  size="lg"
                  className="mt-6 w-full"
                  disabled={!enabled}
                >
                  {enabled ? (
                    <Link to="/register" search={{ combo: key }} hash="registration-card">
                      Register Now <Users />
                    </Link>
                  ) : (
                    <span>{eventsOpen ? "Currently unavailable" : "Registration closed"}</span>
                  )}
                </Button>
              </article>
            );
          },
        )}
      </div>
    </section>
  );
}
