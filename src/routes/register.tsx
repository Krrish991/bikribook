import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { saveRegistration } from "@/lib/security.functions";
import { registerSchema, SECURITY_QUESTIONS } from "@/lib/security";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Sign up — BikriBook" },
      { name: "description", content: "Create your BikriBook account and register your shop." },
      { property: "og:title", content: "Sign up — BikriBook" },
      { property: "og:description", content: "Create your BikriBook account." },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const save = useServerFn(saveRegistration);
  const [f, setF] = useState({ ownerName: "", email: "", password: "", shopName: "", businessType: "", question: "", answer: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = registerSchema.safeParse(f);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check the form"); return; }
    const v = parsed.data;
    setBusy(true);
    try {
      // Retry-safe: if an earlier attempt already created the account, skip sign-up.
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        const { data, error } = await supabase.auth.signUp({ email: v.email, password: v.password });
        if (error) { toast.error(error.message); return; }
        if (!data.session) { toast.error("Account created, but could not sign in. Please log in."); return; }
      }
      await save({ data: { ownerName: v.ownerName, shopName: v.shopName, businessType: v.businessType, question: v.question, answer: v.answer } });
      toast.success("Welcome to BikriBook!");
      navigate({ to: "/dashboard" });
    } catch {
      toast.error("Could not finish registration, please try again");
    } finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-8 shadow-sm">
        <Link to="/" className="font-display text-2xl font-bold text-primary">BikriBook</Link>
        <h1 className="mt-4 font-display text-2xl font-semibold">Register your business</h1>
        <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-4">
          <div className="grid gap-2"><Label htmlFor="ownerName">Your name</Label><Input id="ownerName" maxLength={100} value={f.ownerName} onChange={set("ownerName")} /></div>
          <div className="grid gap-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" value={f.email} onChange={set("email")} /></div>
          <div className="grid gap-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" value={f.password} onChange={set("password")} /><p className="text-xs text-muted-foreground">At least 8 characters</p></div>
          <div className="grid gap-2"><Label htmlFor="shopName">Shop name</Label><Input id="shopName" maxLength={100} placeholder="e.g. Sharma Tea Corner" value={f.shopName} onChange={set("shopName")} /></div>
          <div className="grid gap-2"><Label htmlFor="businessType">Type of business</Label><Input id="businessType" maxLength={60} placeholder="e.g. Tea stall" value={f.businessType} onChange={set("businessType")} /></div>
          <div className="grid gap-2">
            <Label htmlFor="question">Security question</Label>
            <select id="question" value={f.question} onChange={set("question")} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm">
              <option value="">Choose a question</option>
              {SECURITY_QUESTIONS.map((q) => <option key={q} value={q}>{q}</option>)}
            </select>
          </div>
          <div className="grid gap-2"><Label htmlFor="answer">Security answer</Label><Input id="answer" maxLength={100} value={f.answer} onChange={set("answer")} /><p className="text-xs text-muted-foreground">Used to reset your password. Not case-sensitive.</p></div>
          <Button type="submit" disabled={busy}>{busy ? "Creating account…" : "Create account"}</Button>
        </form>
        <Link to="/auth" className="mt-4 block text-center text-sm text-muted-foreground hover:text-foreground">Already have an account? Log in</Link>
      </div>
    </div>
  );
}
