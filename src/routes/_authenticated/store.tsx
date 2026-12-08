import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { myItemsQuery, profileQuery, storeQuery } from "@/lib/planit-queries";
import { COINS_PER_LEVEL, COINS_PER_STICKER, STORE_KINDS, rarityInfo } from "@/lib/levels";
import { MyAvatar } from "@/components/planit/AvatarBadge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/store")({
  head: () => ({
    meta: [
      { title: "Space store — planit" },
      { name: "description", content: "Spend your coins on avatar looks, clothes, accessories and pets." },
      { property: "og:title", content: "Space store — planit" },
      { property: "og:description", content: "Spend your coins on avatar looks, clothes, accessories and pets." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Store,
});

function Store() {
  const { data: items = [] } = useQuery(storeQuery);
  const { data: mine = [] } = useQuery(myItemsQuery);
  const { data: me } = useQuery(profileQuery);
  const [kind, setKind] = useState<string>("avatar");
  const qc = useQueryClient();
  const owned = new Set(mine.map((m) => m.item_id));
  const coins = me?.coins ?? 0;

  const buy = useMutation({
    mutationFn: async (id: string) => {
      const { data: left, error } = await supabase.rpc("buy_item", { _item: id });
      if (error) throw new Error(error.message);
      // Show the new balance straight away, even if equipping below fails.
      qc.setQueryData(profileQuery.queryKey, (p) => (p ? { ...p, coins: left } : p));
      const eq = await supabase.rpc("set_equipped", { _item: id, _on: true });
      if (eq.error) throw new Error(eq.error.message);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["my-items"] });
    },
    onSuccess: (_d, id) => {
      const it = items.find((i) => i.id === id);
      toast.success(`${it?.emoji ?? "🎁"} ${it?.name ?? "Item"} is yours — and you're wearing it!`);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mt-4 space-y-6">
      <section className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-3xl bg-card p-6 shadow-soft">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold">Space store 🛍️</h1>
          <p className="text-sm text-muted-foreground">Earn {COINS_PER_STICKER} coins per sticker and {COINS_PER_LEVEL} coins per new world.</p>
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-sun px-4 py-1 font-display text-xl font-semibold text-foreground" aria-live="polite">🪙 {coins} coins</p>
        </div>
        <Link to="/profile" className="flex flex-col items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-primary" aria-label="Customise in my profile">
          <MyAvatar avatar={me?.avatar ?? "🪐"} size="lg" />
          <span className="mt-2">Customise →</span>
        </Link>
      </section>
      <div className="flex flex-wrap gap-2">
        {STORE_KINDS.map((k) => (
          <button key={k.id} onClick={() => setKind(k.id)} aria-pressed={kind === k.id} className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", kind === k.id ? "bg-primary text-primary-foreground shadow-soft" : "bg-card")}>
            {k.emoji} {k.label}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {/* Cheapest (common) first, legendary last */}
        {items.filter((i) => i.kind === kind).sort((a, b) => a.price - b.price).map((i, n) => {
          const r = rarityInfo(i.rarity);
          const have = owned.has(i.id);
          const afford = coins >= i.price;
          return (
            <li key={i.id} className="animate-pop flex flex-col items-center rounded-3xl bg-card p-5 text-center shadow-soft" style={{ animationDelay: `${n * 0.04}s` }}>
              <span className={cn("flex h-20 w-20 items-center justify-center rounded-full text-5xl transition-transform hover:scale-110 hover:rotate-6", i.kind === "avatar" ? i.id : "bg-muted")}>
                {i.kind === "avatar" ? (me?.avatar ?? "🪐") : i.emoji}
              </span>
              <p className="mt-3 font-semibold">{i.name}</p>
              <span className={cn("mt-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", r.badge)}>{r.label}</span>
              <p className="text-sm text-muted-foreground">🪙 {i.price}</p>
              <Button
                className="mt-3 w-full rounded-full bg-gradient-primary"
                disabled={have || !afford || buy.isPending}
                onClick={() => buy.mutate(i.id)}
              >
                {have ? "Owned ✓" : afford ? "Buy" : `Need ${i.price - coins} more`}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
