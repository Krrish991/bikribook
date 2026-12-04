import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { getSecurityQuestion, resetPasswordWithAnswer } from "@/lib/security.functions";
import { emailSchema, resetSchema } from "@/lib/security";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Forgot password — BikriBook" }, { name: "description", content: "Reset your BikriBook password." }] }),
  component: ForgotPage,
});

function ForgotPage() {
  const navigate = useNavigate();
  const ask = useServerFn(getSecurityQuestion);
  const reset = useServerFn(resetPasswordWithAnswer);
  const [email, setEmail] = useState("");
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  async function onEmail(e: FormEvent) {
    e.preventDefault();
    const p = emailSchema.safeParse(email);
    if (!p.success) { toast.error("Enter a valid email"); return; }
    setBusy(true);
    try { setQuestion((await ask({ data: { email: p.data } })).question); }
    catch { toast.error("Something went wrong, please try again"); }
    finally { setBusy(false); }
  }

  async function onReset(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) { toast.error("Passwords do not match"); return; }
    const p = resetSchema.safeParse({ email, answer, password });
    if (!p.success) { toast.error(p.error.issues[0]?.message ?? "Check the form"); return; }
    setBusy(true);
    try {
      const r = await reset({ data: p.data });
      if (!r.ok) { toast.error(r.error); return; }
      toast.success("Password updated! Log in with your new password.");
      navigate({ to: "/auth" });
    } catch { toast.error("Something went wrong, please try again"); }
    finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-sm">
        <Link to="/" className="font-display text-2xl font-bold text-primary">BikriBook</Link>
        <h1 className="mt-4 font-display text-2xl font-semibold">Forgot password</h1>
        {!question ? (
          <form onSubmit={onEmail} noValidate className="mt-6 grid gap-4">
            <div className="grid gap-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <Button type="submit" disabled={busy}>Continue</Button>
          </form>
        ) : (
          <form onSubmit={onReset} noValidate className="mt-6 grid gap-4">
            <p className="rounded-md bg-muted p-3 text-sm" data-testid="security-question">{question}</p>
            <div className="grid gap-2"><Label htmlFor="answer">Your answer</Label><Input id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} /></div>
            <div className="grid gap-2"><Label htmlFor="password">New password</Label><Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            <div className="grid gap-2"><Label htmlFor="confirm">Confirm password</Label><Input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
            <Button type="submit" disabled={busy}>Reset password</Button>
          </form>
        )}
        <Link to="/auth" className="mt-4 block text-center text-sm text-muted-foreground hover:text-foreground">Back to login</Link>
      </div>
    </div>
  );
}
