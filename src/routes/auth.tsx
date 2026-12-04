import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Login — BikriBook" },
      { name: "description", content: "Log in to BikriBook or create a new account." },
      { property: "og:title", content: "Login — BikriBook" },
      { property: "og:description", content: "Log in to BikriBook." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function GoogleLogo() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function loginErrorMessage(error: { message: string; name: string; code?: string | undefined; status?: number | undefined }) {
  const m = error.message.toLowerCase();
  if (error.code === "invalid_credentials" || m.includes("invalid login credentials")) return "Wrong email or password";
  if (error.code === "email_not_confirmed" || m.includes("email not confirmed")) return "Your email is not confirmed yet";
  if (error.status === 429 || error.code === "over_request_rate_limit" || m.includes("rate limit") || m.includes("too many")) return "Too many attempts, please wait a few minutes and try again";
  if (error.name === "AuthRetryableFetchError" || m.includes("failed to fetch") || m.includes("network")) return "Network problem, check your internet connection and try again";
  return error.message;
}

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) { toast.error(loginErrorMessage(error)); return; }
    navigate({ to: "/dashboard" });
  }

  async function social(provider: "google") {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) { toast.error("Could not log in, please try again"); return; }
    if (result.redirected) return;
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-sm">
        <Link to="/" className="font-display text-2xl font-bold text-primary">BikriBook</Link>
        <h1 className="mt-4 font-display text-2xl font-semibold">Welcome back</h1>
        <div className="mt-6 grid gap-2">
          <Button type="button" variant="outline" onClick={() => social("google")}><GoogleLogo /> Continue with Google</Button>
        </div>
        <div className="my-6 text-center text-xs text-muted-foreground">or with email</div>
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="grid gap-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            <Link to="/forgot-password" className="justify-self-end text-xs text-muted-foreground hover:text-foreground">Forgot password?</Link></div>
          <Button type="submit" disabled={busy}>Login</Button>
        </form>
        <Link to="/register" className="mt-4 block text-center text-sm text-muted-foreground hover:text-foreground">Need an account? Sign up</Link>
      </div>
    </div>
  );
}
