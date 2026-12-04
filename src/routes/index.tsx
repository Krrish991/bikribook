import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, CalendarDays, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BikriBook — Daily sales tracker" },
      { name: "description", content: "Track what sold, how much, and what you earned every day with BikriBook." },
      { property: "og:title", content: "BikriBook — Daily sales tracker" },
      { property: "og:description", content: "A simple daily sales register for entrepreneurs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { icon: CalendarDays, title: "Daily entries", text: "Record each day's sales — item, quantity and price — in seconds." },
  { icon: TrendingUp, title: "Instant totals", text: "See your day's earnings and best sellers automatically." },
  { icon: BookOpen, title: "Past records", text: "Pick any date and see that day's full sales." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="font-display text-2xl font-bold text-primary">BikriBook</span>
        <Button asChild variant="outline"><Link to="/auth">Login</Link></Button>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-12">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent-foreground/70">Your digital sales ledger</p>
        <h1 className="mt-4 max-w-3xl font-display text-5xl font-bold leading-tight text-foreground md:text-7xl">
          What did you <span className="text-primary">sell</span> today?
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Record your business's daily sales in BikriBook. What sold, how much, and what you earned — all in one place, always safe.
        </p>
        <Button asChild size="lg" className="mt-10 h-12 px-8 text-base"><Link to="/auth">Register your business — free</Link></Button>
        <div className="mt-20 grid gap-6 md:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-6">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-display text-xl font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
