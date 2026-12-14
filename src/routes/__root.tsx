import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import { SiteContentProvider } from "@/components/site-content-provider";
import { getPublicSiteContent } from "@/lib/site-content.functions";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 pt-20">
      <div className="paper-panel max-w-lg p-10 text-center">
        <h1 className="brush-title text-8xl">404</h1>
        <h2 className="mt-5 font-display text-3xl font-black uppercase italic">Wrong turn, player.</h2>
        <p className="mt-3">The page you're looking for doesn't exist or has been moved.</p>
        <ButtonLinkHome />
      </div>
    </div>
  );
}

function ButtonLinkHome() {
  return <Link to="/" className="mt-7 inline-flex bg-navy-deep px-6 py-3 font-display font-black uppercase italic text-paper">Back to IT JATRAA</Link>;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const errorMessage =
    error instanceof Error
      ? error.message
      : error &&
          typeof error === "object" &&
          "message" in error &&
          typeof error.message === "string"
        ? error.message
        : "";
  const missingSupabaseConfiguration = errorMessage.includes(
    "Missing Supabase environment variable(s)",
  );
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4 pt-20">
      <div className="paper-panel max-w-lg p-10 text-center">
        <h1 className="font-display text-4xl font-black uppercase italic">
          {missingSupabaseConfiguration ? "Supabase connection missing" : "This round didn't load"}
        </h1>
        <p className="mt-3">
          {missingSupabaseConfiguration
            ? "Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY for the server, plus VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY for the client build in Vercel, then redeploy. Admin authentication must remain enabled."
            : "Something went wrong. Try again or head back to the main event."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={() => { router.invalidate(); reset(); }} className="bg-navy-deep px-5 py-3 font-display font-bold uppercase text-paper">Try again</button>
          <a href="/" className="border border-paper-foreground/30 px-5 py-3 font-display font-bold uppercase">Go home</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: () => getPublicSiteContent(),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "IT JATRAA | Orbit School & IT Club of Orbit" },
      { name: "description", content: "Register for HACKATHON, ESPORTS, and ROBO BATTLE at IT JATRAA on Poush 09–10." },
      { name: "author", content: "IT Club of Orbit" },
      { property: "og:title", content: "IT JATRAA" },
      { property: "og:description", content: "5 arenas. 2 days. 1 epic showdown." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico?v=2", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:ital,wght@0,700;0,800;0,900;1,700;1,800;1,900&family=Permanent+Marker&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return <html lang="en"><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const siteContent = Route.useLoaderData();
  const router = useRouter();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <SiteContentProvider content={siteContent}>
        <SiteHeader />
        <Outlet />
        <Toaster theme="dark" position="bottom-right" />
      </SiteContentProvider>
    </QueryClientProvider>
  );
}
