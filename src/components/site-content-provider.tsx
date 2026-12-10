import { createContext, useContext, type CSSProperties, type ReactNode } from "react";

import type { SiteContent } from "@/lib/site-content";

type ThemeStyles = CSSProperties & {
  "--primary": string;
  "--primary-foreground": string;
  "--background": string;
  "--foreground": string;
  "--paper": string;
  "--paper-foreground": string;
  "--navy-deep": string;
  "--secondary": string;
  "--secondary-foreground": string;
  "--accent": string;
  "--accent-foreground": string;
};

const SiteContentContext = createContext<SiteContent | null>(null);

export function SiteContentProvider({
  content,
  children,
}: {
  content: SiteContent;
  children: ReactNode;
}) {
  const themeStyles: ThemeStyles = {
    "--primary": content.theme.primary,
    "--primary-foreground": content.theme.primaryForeground,
    "--background": content.theme.background,
    "--foreground": content.theme.foreground,
    "--paper": content.theme.paper,
    "--paper-foreground": content.theme.paperForeground,
    "--navy-deep": content.theme.navyDeep,
    "--secondary": content.theme.secondary,
    "--secondary-foreground": content.theme.secondaryForeground,
    "--accent": content.theme.secondary,
    "--accent-foreground": content.theme.secondaryForeground,
  };

  return (
    <SiteContentContext.Provider value={content}>
      <div className="min-h-screen bg-background text-foreground" style={themeStyles}>
        {children}
      </div>
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  const content = useContext(SiteContentContext);
  if (!content) throw new Error("Site content is not available outside its provider.");
  return content;
}
