import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { profileSchema } from "@/lib/security";

export const Route = createFileRoute("/_authenticated/complete-profile")({
  head: () => ({
    meta: [
      { title: "Complete your profile — BikriBook" },
      { name: "description", content: "Tell BikriBook about your business type and what you sell." },
      { property: "og:title", content: "Complete your profile — BikriBook" },
      { property: "og:description", content: "Set up your business on BikriBook." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [f, setF] = useState({ ownerName: "", shopName: "", businessType: "" });

  const save = useMutation({
    mutationFn: async (v: { ownerName: string; shopName: string; businessType: string }) => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("not signed in");
      const { error } = await supabase.from("business_profiles").upsert({
        user_id: u.user.id, owner_name: v.ownerName, business_name: v.shopName, business_type: v.businessType,
      });
      if (error) throw error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["business-profile"] }); toast.success("Business registered!"); navigate({ to: "/dashboard" }); },
    onError: () => toast.error("Could not save, please try again"),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const p = profileSchema.safeParse(f);
    if (!p.success) { toast.error(p.error.issues[0]?.message ?? "Check the form"); return; }
    save.mutate(p.data);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-8 shadow-sm">
        <span className="font-display text-2xl font-bold text-primary">BikriBook</span>
        <h1 className="mt-4 font-display text-2xl font-semibold">Complete your profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tell us a little about your business to get started.</p>
        <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-4">
          <div className="grid gap-2"><Label htmlFor="owner">Your name</Label><Input id="owner" maxLength={100} value={f.ownerName} onChange={(e) => setF({ ...f, ownerName: e.target.value })} /></div>
          <div className="grid gap-2"><Label htmlFor="shop">Shop name</Label><Input id="shop" maxLength={100} placeholder="e.g. Sharma Tea Corner" value={f.shopName} onChange={(e) => setF({ ...f, shopName: e.target.value })} /></div>
          <div className="grid gap-2"><Label htmlFor="btype">Type of business</Label><Input id="btype" maxLength={60} placeholder="e.g. Tea stall" value={f.businessType} onChange={(e) => setF({ ...f, businessType: e.target.value })} /></div>
          <Button type="submit" disabled={save.isPending}>Save and continue</Button>
        </form>
      </div>
    </div>
  );
}
