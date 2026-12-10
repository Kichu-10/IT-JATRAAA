import { Map, Target } from "lucide-react";

export function PubgMatchPlan({ compact = false, maps }: { compact?: boolean; maps: string[] }) {
  return (
    <div className={compact ? "mt-6" : "mt-10 border bg-card p-6 md:p-8"}>
      <div className="flex items-center gap-3">
        <Target className="text-primary" />
        <div>
          <p className="font-display text-2xl font-black uppercase italic">PUBG match plan</p>
          <p className="text-sm text-muted-foreground">Six matches in selection and six in the final — the same map order in both stages.</p>
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {maps.map((map, index) => (
          <div key={`${map}-${index}`} className="flex items-center gap-3 border bg-background p-3 text-foreground">
            <span className="flex size-9 items-center justify-center bg-primary font-display text-lg font-black text-primary-foreground">{index + 1}</span>
            <div>
              <p className="font-display text-lg font-black uppercase italic">{map}</p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground"><Map className="size-3" /> Match {index + 1}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
