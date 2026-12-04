import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/register")({
  head: () => ({
    meta: [
      { title: "Register your business — BikriBook" },
      { name: "description", content: "Tell BikriBook about your business type and what you sell." },
      { property: "og:title", content: "Register your business — BikriBook" },
      { property: "og:description", content: "Set up your business on BikriBook." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegisterPage,
});

const TYPES = ["Tea stall / Café", "Restaurant / Dhaba", "Bakery / Sweets", "Grocery / Kirana", "Street food", "Clothing", "Other"];

function RegisterPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [owner, setOwner] = useState("");
  const [business, setBusiness] = useState("");
  const [type, setType] = useState("");
  const [other, setOther] = useState("");
  const [sells, setSells] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("not signed in");
      const { error } = await supabase.from("business_profiles").upsert({
        user_id: u.user.id, owner_name: owner.trim(), business_name: business.trim(),
        business_type: type === "Other" ? other.trim() : type, sells: sells.trim(),
      });
      if (error) throw error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["business-profile"] }); toast.success("Business registered!"); navigate({ to: "/dashboard" }); },
    onError: () => toast.error("Could not save, please try again"),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!owner.trim() || !business.trim() || !sells.trim()) {
      toast.error("Enter your name, business name, and what you sell");
      return;
    }
    if (!type || (type === "Other" && !other.trim())) { toast.error("Choose your business type"); return; }
    save.mutate();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-8 shadow-sm">
        <span className="font-display text-2xl font-bold text-primary">BikriBook</span>
        <h1 className="mt-4 font-display text-2xl font-semibold">Register your business</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tell us a little about your business to get started.</p>
        <form onSubmit={onSubmit} className="mt-6 grid gap-4">
          <div className="grid gap-2"><Label htmlFor="owner">Your name</Label><Input id="owner" required value={owner} onChange={(e) => setOwner(e.target.value)} /></div>
          <div className="grid gap-2"><Label htmlFor="business">Business name</Label><Input id="business" required placeholder="e.g. Sharma Tea Corner" value={business} onChange={(e) => setBusiness(e.target.value)} /></div>
          <div className="grid gap-2">
            <Label>Type of business</Label>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <Button key={t} type="button" size="sm" variant={type === t ? "default" : "outline"} aria-pressed={type === t} onClick={() => setType(t)}>{t}</Button>
              ))}
            </div>
            {type === "Other" && <Input aria-label="Other business type" placeholder="Describe your business type" value={other} onChange={(e) => setOther(e.target.value)} />}
          </div>
          <div className="grid gap-2"><Label htmlFor="sells">What do you sell?</Label><Textarea id="sells" required placeholder="e.g. Tea, coffee, toast, samosa" value={sells} onChange={(e) => setSells(e.target.value)} /></div>
          <Button type="submit" disabled={save.isPending}>Complete registration</Button>
        </form>
      </div>
    </div>
  );
}
