import { Bot, Code2, Gamepad2, Trophy } from "lucide-react";
import { ItJatraLogo } from "@/components/it-jatra-logo";
import { useSiteContent } from "@/components/site-content-provider";

export function EventPosterVisual() {
  const { brand } = useSiteContent();
  return (
    <div className="relative mx-auto w-full max-w-lg rotate-2 bg-primary p-3 shadow-poster">
      <div className="border bg-background p-5 grunge-scratch sm:p-7">
        <div className="relative h-20 overflow-hidden border bg-navy-deep sm:h-24">
          <img
            src={brand.posterUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-[center_8%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-deep/75 via-navy-deep/15 to-transparent" />
          <p className="relative flex h-full items-end justify-center pb-2 font-display text-xs font-bold uppercase tracking-widest text-white sm:text-sm">
            Orbit School × IT Club of Orbit
          </p>
        </div>
        <div className="relative mt-7 text-center">
          <ItJatraLogo
            className="mx-auto h-36 w-full max-w-[26rem]"
            alt="IT Jatraaa, Orbit College"
          />
          <p className="mt-2 font-brush text-3xl text-primary">{brand.year}</p>
          <div className="tape-strip mx-auto mt-5 -rotate-1 px-4 py-3 font-display text-lg font-black uppercase italic">
            {brand.tagline}
          </div>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3 text-paper-foreground">
          <div className="bg-paper p-4">
            <Code2 className="text-primary" />
            <p className="mt-2 font-display text-xl font-black uppercase italic">Hackathon</p>
          </div>
          <div className="bg-paper p-4">
            <Gamepad2 className="text-secondary" />
            <p className="mt-2 font-display text-xl font-black uppercase italic">Gaming</p>
          </div>
          <div className="bg-paper p-4">
            <Bot className="text-primary" />
            <p className="mt-2 font-display text-xl font-black uppercase italic">Robotics</p>
          </div>
          <div className="bg-paper p-4">
            <Trophy className="text-secondary" />
            <p className="mt-2 font-display text-xl font-black uppercase italic">Finals</p>
          </div>
        </div>
        <p className="mt-6 text-center font-display text-xl font-bold uppercase italic">
          {brand.dateEnglish} <span className="text-primary">|</span> {brand.dateNepali}
        </p>
      </div>
    </div>
  );
}
