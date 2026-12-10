import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAdmin, type AuthContext } from "@/lib/admin.functions";
import { requireAppDatabase } from "@/lib/cloudflare-env";
import { readSiteContent, writeSiteContent } from "@/lib/site-content-database";
import { siteContentSchema } from "@/lib/site-content";

export const getPublicSiteContent = createServerFn({ method: "GET" }).handler(async () => {
  const { content } = await readSiteContent(await requireAppDatabase());
  return content;
});

export const saveSiteContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => siteContentSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as AuthContext);
    return writeSiteContent(await requireAppDatabase(), data);
  });
