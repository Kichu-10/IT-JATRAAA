import { cn } from "@/lib/utils";
import { useSiteContent } from "@/components/site-content-provider";

export function ItJatraLogo({ className, alt = "" }: { className?: string; alt?: string }) {
  const { brand } = useSiteContent();
  return (
    <span
      className={cn("logo-3d relative isolate block shrink-0", className)}
      aria-hidden={alt ? undefined : true}
    >
      <img
        src={brand.logoUrl}
        alt={alt}
        className="logo-3d-face relative h-full w-full object-contain"
      />
    </span>
  );
}
