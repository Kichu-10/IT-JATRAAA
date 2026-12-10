import { Bot, Code2, Crown, Gamepad2, Trophy } from "lucide-react";
import organizerLogos from "@/assets/orbit-it-club-logos.png.asset.json";

export function EventPosterVisual() {
  return <div className="relative mx-auto w-full max-w-lg rotate-2 bg-primary p-3 shadow-poster">
    <div className="border bg-background p-5 grunge-scratch sm:p-7">
      <div className="bg-paper p-2"><img src={organizerLogos.url} alt="Orbit School and IT Club of Orbit logos" className="w-full" /></div>
      <div className="relative mt-7 text-center">
        <Crown className="mx-auto size-12 -rotate-6 text-primary" fill="currentColor" />
        <p className="brush-title mt-3 text-7xl sm:text-8xl">IT JATRAA</p>
        <p className="mt-2 font-brush text-3xl text-primary">2083</p>
        <div className="tape-strip mx-auto mt-5 -rotate-1 px-4 py-3 font-display text-lg font-black uppercase italic">5 arenas. 4 days. 1 epic showdown.</div>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-3 text-paper-foreground">
        <div className="bg-paper p-4"><Code2 className="text-primary" /><p className="mt-2 font-display text-xl font-black uppercase italic">Hackathon</p></div>
        <div className="bg-paper p-4"><Gamepad2 className="text-primary" /><p className="mt-2 font-display text-xl font-black uppercase italic">Gaming</p></div>
        <div className="bg-paper p-4"><Bot className="text-primary" /><p className="mt-2 font-display text-xl font-black uppercase italic">Robotics</p></div>
        <div className="bg-paper p-4"><Trophy className="text-primary" /><p className="mt-2 font-display text-xl font-black uppercase italic">Finals</p></div>
      </div>
      <p className="mt-6 text-center font-display text-xl font-bold uppercase italic">Poush 09–12 <span className="text-primary">|</span> पौष ०९–१२</p>
    </div>
  </div>;
}
