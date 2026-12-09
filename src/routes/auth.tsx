import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Admin Login | TECHFEST 2083" },
    { name: "description", content: "Secure organizer login for the TECHFEST 2083 registration dashboard." },
    { property: "og:title", content: "TECHFEST 2083 Admin Portal" },
    { property: "og:description", content: "Secure access for authorized TECHFEST organizers." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: AuthPage,
});

function GoogleMark() {
  return <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}

function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: "/admin", replace: true }); });
  }, [navigate]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      if (mode === "signin") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        await navigate({ to: "/admin", replace: true });
      } else if (mode === "signup") {
        if (email.trim().toLowerCase() !== "itcluboforbit2063@gmail.com") throw new Error("Self-service admin creation is limited to the official IT Club account.");
        if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
        const { error: authError } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } });
        if (authError) throw authError;
        setMessage("Check your email to confirm the admin account, then return here to sign in.");
      } else {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (authError) throw authError;
        setMessage("If this account exists, a password reset link has been sent.");
      }
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Authentication failed. Please try again."); }
    finally { setBusy(false); }
  }

  async function socialSignIn(provider: "google" | "lovable") {
    setError(""); setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/admin", replace: true });
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Sign-in failed. Please try again."); setBusy(false); }
  }

  return <main className="flex min-h-screen items-center justify-center px-4 pb-14 pt-28"><div className="w-full max-w-md"><Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="size-4" /> Back to TECHFEST</Link><div className="border bg-card p-7 shadow-poster sm:p-9"><div className="flex size-12 items-center justify-center bg-primary text-primary-foreground"><LockKeyhole /></div><p className="eyebrow mt-6">Organizer access</p><h1 className="mt-2 font-display text-5xl font-black uppercase italic">{mode === "signin" ? "Admin login" : mode === "signup" ? "Create admin" : "Reset password"}</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{mode === "signin" ? "Sign in to manage registrations and event availability." : mode === "signup" ? "Create the first admin account using the official IT Club email. Email confirmation is required." : "Enter your account email to receive a secure reset link."}</p>
    {mode !== "forgot" && <div className="mt-7 space-y-3"><Button type="button" variant="google" size="lg" className="w-full" disabled={busy} onClick={() => socialSignIn("google")}><GoogleMark /> Continue with Google</Button><Button type="button" variant="outline" size="lg" className="w-full" disabled={busy} onClick={() => socialSignIn("lovable")}><LovableMark /> Continue with Lovable</Button><div className="flex items-center gap-3 py-2 text-xs uppercase tracking-widest text-muted-foreground"><span className="h-px flex-1 bg-border" />or use email<span className="h-px flex-1 bg-border" /></div></div>}
    <form onSubmit={handleSubmit} className="space-y-5"><label className="block"><span className="field-label">Email address</span><Input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-12" placeholder="organizer@example.com" /></label>{mode !== "forgot" && <label className="block"><span className="field-label">Password</span><Input type="password" required minLength={mode === "signup" ? 8 : 1} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="h-12" placeholder="Your password" /></label>}{error && <p role="alert" className="border-l-4 border-destructive bg-destructive/10 p-3 text-sm">{error}</p>}{message && <p role="status" className="border-l-4 border-primary bg-primary/10 p-3 text-sm">{message}</p>}<Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>{busy ? <LoaderCircle className="animate-spin" /> : <Mail />}{mode === "signin" ? "Sign in" : mode === "signup" ? "Create admin account" : "Send reset link"}</Button></form>
    <div className="mt-6 flex flex-wrap justify-between gap-3 text-sm text-muted-foreground">{mode === "signin" ? <><button type="button" className="hover:text-primary" onClick={() => { setMode("forgot"); setError(""); setMessage(""); }}>Forgot password?</button><button type="button" className="hover:text-primary" onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>First-time admin setup</button></> : <button type="button" className="hover:text-primary" onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>Back to sign in</button>}</div>
  </div><p className="mt-5 text-center text-xs text-muted-foreground">Only accounts with an admin role can access registration data.</p></div></main>;
}
