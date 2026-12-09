import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeyRound, LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset Admin Password | TECHFEST 2083" },
    { name: "description", content: "Set a new password for your TECHFEST 2083 admin account." },
    { property: "og:title", content: "Reset TECHFEST Admin Password" },
    { property: "og:description", content: "Secure admin account password recovery." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (hash.get("type") === "recovery") setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY") setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (password.length < 8) { setError("Use a password of at least 8 characters."); return; }
    if (password !== confirmation) { setError("The passwords do not match."); return; }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) { setError(updateError.message); return; }
    await navigate({ to: "/admin", replace: true });
  }

  return <main className="flex min-h-screen items-center justify-center px-4 pt-20"><div className="w-full max-w-md border bg-card p-8 shadow-poster"><KeyRound className="size-10 text-primary" /><h1 className="mt-5 font-display text-4xl font-black uppercase italic">Set a new password</h1>{ready ? <form onSubmit={handleSubmit} className="mt-7 space-y-5"><label className="block"><span className="field-label">New password</span><Input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-12" /></label><label className="block"><span className="field-label">Confirm new password</span><Input type="password" required minLength={8} autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="h-12" /></label>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>{busy && <LoaderCircle className="animate-spin" />} Update password</Button></form> : <div className="mt-5"><p className="text-muted-foreground">Open this page using the password recovery link sent to your email.</p><Button asChild variant="outline" className="mt-6"><Link to="/auth">Back to admin login</Link></Button></div>}</div></main>;
}
