import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { myItemsQuery } from "@/lib/planit-queries";
import { PET_COLORS, STORE_KINDS } from "@/lib/levels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Closet() {
  const { data: items = [] } = useQuery(myItemsQuery);
  const qc = useQueryClient();
  const refresh = () => void qc.invalidateQueries({ queryKey: ["my-items"] });

  const equip = useMutation({
    mutationFn: async ({ id, on }: { id: string; on: boolean }) => {
      const { error } = await supabase.rpc("set_equipped", { _item: id, _on: on });
      if (error) throw new Error(error.message);
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });

  if (items.length === 0)
    return (
      <p className="mt-2 text-sm text-muted-foreground">
        Nothing here yet. Visit the <Link to="/store" className="font-semibold text-primary">space store</Link> to spend your coins 🪙
      </p>
    );

  return (
    <div className="mt-3 space-y-4">
      {STORE_KINDS.map((k) => {
        const list = items.filter((i) => i.store_items?.kind === k.id);
        if (!list.length) return null;
        return (
          <div key={k.id}>
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{k.emoji} {k.label}</p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {list.map((i) => (
                <li key={i.item_id} className={cn("rounded-2xl bg-card p-3 shadow-soft", i.equipped && "ring-2 ring-primary")}>
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                    <span className={cn("flex h-12 w-12 items-center justify-center rounded-full text-2xl", k.id === "pet" ? i.color || "bg-sky" : k.id === "avatar" ? i.item_id : "bg-muted")}>
                      {i.store_items?.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{k.id === "pet" && i.nickname ? i.nickname : i.store_items?.name}</p>
                      {k.id === "pet" && i.nickname && <p className="truncate text-xs text-muted-foreground">{i.store_items?.name}</p>}
                    </div>
                    <Button size="sm" variant={i.equipped ? "secondary" : "default"} className="rounded-full" onClick={() => equip.mutate({ id: i.item_id, on: !i.equipped })}>
                      {i.equipped ? (k.id === "pet" ? "With you ✓" : "Wearing ✓") : k.id === "pet" ? "Bring along" : "Wear"}
                    </Button>
                  </div>
                  {k.id === "pet" && <PetEditor itemId={i.item_id} nickname={i.nickname} color={i.color} onSaved={refresh} />}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function PetEditor({ itemId, nickname, color, onSaved }: { itemId: string; nickname: string; color: string; onSaved: () => void }) {
  const [name, setName] = useState(nickname);
  const save = useMutation({
    mutationFn: async (patch: { nickname?: string; color?: string }) => {
      const { data } = await supabase.auth.getUser();
      const { error } = await supabase.from("user_items").update(patch).eq("item_id", itemId).eq("user_id", data.user?.id ?? "");
      if (error) throw new Error(error.message);
    },
    onSuccess: onSaved,
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="mt-3 space-y-2 border-t border-border pt-3">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); save.mutate({ nickname: name.trim().slice(0, 20) }); toast.success("Pet renamed 💕"); }}>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Give your pet a name" aria-label="Pet name" maxLength={20} className="h-8" />
        <Button type="submit" size="sm" variant="outline" className="rounded-full">Save</Button>
      </form>
      <div className="flex gap-1.5" role="group" aria-label="Pet colour">
        {PET_COLORS.map((c) => (
          <button key={c} onClick={() => save.mutate({ color: c })} aria-label={`Colour ${c.replace("bg-", "")}`} aria-pressed={(color || "bg-sky") === c} className={cn("h-7 w-7 rounded-full border-2 border-card", c, (color || "bg-sky") === c && "ring-2 ring-primary")} />
        ))}
      </div>
    </div>
  );
}
