import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { LogOut, Minus, Plus, Save, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchAllPages } from "@/lib/pagination";
import { bumpQty, isDuplicateMenuItem, menuBill, rupees, sortMenuByName, summarizeByRate } from "@/lib/sales";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "My Sales Book — BikriBook" },
      { name: "description", content: "Build your menu and see your daily sales total." },
      { property: "og:title", content: "My Sales Book — BikriBook" },
      { property: "og:description", content: "Daily sales tracking." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function Dashboard() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [date, setDate] = useState(today());
  const [name, setName] = useState("");
  const [rate, setRate] = useState("");
  const [qty, setQty] = useState<Record<string, string>>({});
  // Bumped when a rate edit fails, so the uncontrolled rate inputs snap back to the saved price.
  const [rateReset, setRateReset] = useState(0);

  const profile = useQuery({
    queryKey: ["business-profile"],
    queryFn: async () => {
      const { data, error } = await supabase.from("business_profiles").select("business_name,business_type").maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const menu = useQuery({
    queryKey: ["menu"],
    queryFn: async () => {
      const { data, error } = await supabase.from("menu_items").select("id,name,price").order("created_at");
      if (error) throw error;
      return sortMenuByName(data.map((m) => ({ ...m, price: Number(m.price) })));
    },
  });

  const sales = useQuery({
    queryKey: ["sales", date],
    queryFn: async () => {
      return fetchAllPages(async (from, to) => {
        const { data, error } = await supabase
          .from("sales")
          .select("item_name,quantity,unit_price")
          .eq("sale_date", date)
          .range(from, to);
        if (error) throw error;
        return data ?? [];
      });
    },
  });

  // One line per rate: quantity, rate and amount.
  const dayItems = summarizeByRate(sales.data ?? []);
  const dayTotal = dayItems.reduce((total, item) => total + item.amount, 0);

  const addItem = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("menu_items").insert({ name: name.trim(), price: Number(rate) });
      if (error) throw error;
    },
    onSuccess: () => { setName(""); setRate(""); qc.invalidateQueries({ queryKey: ["menu"] }); },
    onError: (e: { code?: string }) => toast.error(e.code === "23505" ? "This item with the same rate is already on your menu" : "Could not add to menu, please try again"),
  });

  const updateRate = useMutation({
    mutationFn: async ({ id, price }: { id: string; price: number }) => {
      const { error } = await supabase.from("menu_items").update({ price }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["menu"] }),
    onError: (e: { code?: string }) => {
      toast.error(e.code === "23505" ? "This item with the same rate is already on your menu" : "Could not update the rate, please try again");
      setRateReset((n) => n + 1);
      qc.invalidateQueries({ queryKey: ["menu"] });
    },
  });

  const removeItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("menu_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["menu"] }),
    onError: () => toast.error("Could not remove menu item, please try again"),
  });

  const order = menuBill(menu.data ?? [], qty);

  const saveDay = useMutation({
    mutationFn: async () => {
      const rows = order.lines.filter((l) => l.quantity > 0).map((l) => ({ sale_date: date, item_name: l.name, quantity: l.quantity, unit_price: l.price }));
      if (rows.length === 0) throw new Error("empty order");
      const ins = await supabase.from("sales").insert(rows);
      if (ins.error) throw ins.error;
    },
    onSuccess: () => { setQty({}); qc.invalidateQueries({ queryKey: ["sales", date] }); toast.success("Order added — everything is reset for the next customer"); },
    onError: () => toast.error("Could not save, please try again"),
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  /** Saves an edited rate, or puts the old rate back if the new one is blank, negative, or a duplicate. */
  function handleRateBlur(m: { id: string; name: string; price: number }, input: HTMLInputElement) {
    const p = Number(input.value);
    if (input.value === "" || !Number.isFinite(p) || p < 0) { input.value = String(m.price); return; }
    if (p === m.price) return;
    if (isDuplicateMenuItem(menu.data ?? [], m.name, p, m.id)) {
      toast.error("This item with the same rate is already on your menu");
      input.value = String(m.price);
      return;
    }
    updateRate.mutate({ id: m.id, price: p });
  }

  function onAdd(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || rate === "" || Number(rate) < 0) { toast.error("Enter an item name and rate"); return; }
    if (isDuplicateMenuItem(menu.data ?? [], name, Number(rate))) { toast.error("This item with the same rate is already on your menu"); return; }
    addItem.mutate();
  }

  const items = menu.data ?? [];
  if (profile.isSuccess && !profile.data) return <Navigate to="/register" replace />;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="min-w-0">
            <span className="font-display text-2xl font-bold text-primary">BikriBook</span>
            {profile.data && <p className="truncate text-sm text-muted-foreground">{profile.data.business_name} · {profile.data.business_type}</p>}
          </div>
          <Button variant="ghost" size="sm" onClick={signOut}><LogOut className="h-4 w-4" /> Logout</Button>
        </div>
      </header>
      <main className="mx-auto grid max-w-5xl gap-8 px-6 py-8 lg:grid-cols-[2fr_3fr]">
        <section className="h-fit rounded-xl border bg-card">
          <div className="border-b px-5 py-3">
            <h2 className="font-display text-lg font-semibold">1. My menu</h2>
            <p className="text-sm text-muted-foreground">Add all your items and their rates first</p>
          </div>
          <form onSubmit={onAdd} className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] items-end gap-2 p-5">
            <div className="grid gap-1"><Label htmlFor="name">Item</Label><Input id="name" placeholder="e.g. Tea" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="grid gap-1"><Label htmlFor="rate">Rate ₹</Label><Input id="rate" type="number" min="0" step="any" value={rate} onChange={(e) => setRate(e.target.value)} /></div>
            <Button type="submit" size="icon" aria-label="Add to menu" disabled={addItem.isPending}><Plus className="h-4 w-4" /></Button>
          </form>
          {items.length === 0 ? <p className="px-5 pb-5 text-muted-foreground">Your menu is empty.</p> : (
            <ul className="divide-y border-t">
              {items.map((m) => (
                <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_6rem_auto] items-center gap-2 px-5 py-2">
                  <span className="truncate font-medium">{m.name}</span>
                  <Input key={`${m.id}-${m.price}-${rateReset}`} aria-label={`${m.name} rate`} type="number" min="0" step="any" defaultValue={m.price}
                    onBlur={(e) => handleRateBlur(m, e.target)} />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`Remove ${m.name}`}><Trash2 className="h-4 w-4" /></Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove {m.name} from your menu?</AlertDialogTitle>
                        <AlertDialogDescription>Previously recorded sales will not be changed.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          onClick={() => removeItem.mutate(m.id)}
                        >
                          Remove item
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border bg-card">
          <div className="grid gap-3 border-b px-5 py-3 sm:flex sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">2. Daily sales</h2>
              <p className="text-sm text-muted-foreground">Enter each customer's order with + / −, then press "Add order"</p>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-44" />
            </div>
          </div>
          {items.length === 0 ? <p className="p-5 text-muted-foreground">Create your menu on the left first.</p> : (
            <>
              <ul className="divide-y">
                {order.lines.map((l) => (
                  <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_9.5rem] items-center gap-3 px-5 py-2">
                    <span className="truncate font-medium">{l.name}{items.filter((x) => x.name.trim().toLowerCase() === l.name.trim().toLowerCase()).length > 1 && <span className="text-sm text-muted-foreground"> ({rupees(l.price)})</span>}</span>
                    <QtyStepper value={qty[l.id] ?? ""} label={`${l.name} ${rupees(l.price)}`} onChange={(v) => setQty((q) => ({ ...q, [l.id]: v }))} />
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t px-5 py-3">
                <p className="min-w-0 text-sm text-muted-foreground">This customer's bill: <span className="font-semibold text-foreground">{rupees(order.total)}</span></p>
                <Button onClick={() => saveDay.mutate()} disabled={saveDay.isPending || order.lines.every((l) => l.quantity === 0)}><Save className="h-4 w-4" /> Add order</Button>
              </div>
              <div className="border-t">
                <h3 className="px-5 pt-4 font-display font-semibold">Today's sales</h3>
                {dayItems.length === 0 ? <p className="px-5 py-3 text-sm text-muted-foreground">No orders added yet.</p> : (
                  <ul className="divide-y">
                    {dayItems.map((l) => (
                      <li key={`${l.item.toLowerCase()}-${l.price}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-5 py-2">
                        <span className="min-w-0 truncate">
                          {l.item} <span className="text-sm text-muted-foreground">({rupees(l.price)})</span>{" "}
                          <span className="font-display font-bold" data-testid={`day-count-${l.item.trim().toLowerCase()}-${l.price}`}>× {l.quantity}</span>
                        </span>
                        <span className="font-semibold">{rupees(l.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-b-xl bg-primary px-5 py-4 text-primary-foreground">
                <div className="min-w-0">
                  <p className="text-sm opacity-80">Total earnings</p>
                  <p className="font-display text-3xl font-bold" data-testid="grand-total">{rupees(dayTotal)}</p>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

/** Quantity: − / number / +, never below 0. */
function QtyStepper({ value, label, onChange }: { value: string; label: string; onChange: (v: string) => void }) {
  const atZero = (Number(value) || 0) <= 0;
  return (
    <div className="flex items-center gap-1 rounded-lg border bg-background p-1">
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label={`Decrease ${label} by 1`}
        onClick={() => onChange(bumpQty(value, -1))} disabled={atZero}>
        <Minus className="h-4 w-4" />
      </Button>
      <Input aria-label={`${label} quantity`} type="number" min="0" step="any" placeholder="0" value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 w-full min-w-0 border-0 bg-transparent px-1 text-center shadow-none focus-visible:ring-0" />
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label={`Increase ${label} by 1`}
        onClick={() => onChange(bumpQty(value, 1))}>
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}
