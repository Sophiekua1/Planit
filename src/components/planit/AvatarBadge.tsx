import { useQuery } from "@tanstack/react-query";
import { myItemsQuery } from "@/lib/planit-queries";
import { cn } from "@/lib/utils";

const BG: Record<string, string> = { "bg-mint": "bg-mint", "bg-sky": "bg-sky", "bg-lilac": "bg-lilac", "bg-sun": "bg-sun", "bg-peach": "bg-peach" };

/** The signed-in user's avatar with their equipped look, clothes, accessory and pet. */
export function MyAvatar({ avatar, size = "md" }: { avatar: string; size?: "sm" | "md" | "lg" }) {
  const { data: items = [] } = useQuery(myItemsQuery);
  const on = (kind: string) => items.find((i) => i.equipped && i.store_items?.kind === kind);
  const look = on("avatar");
  const clothes = on("clothes");
  const acc = on("accessory");
  const pet = on("pet");
  const dims = { sm: "h-9 w-9 text-xl", md: "h-16 w-16 text-4xl", lg: "h-28 w-28 text-6xl" }[size];
  const small = { sm: "text-xs", md: "text-xl", lg: "text-4xl" }[size];
  return (
    <span className="relative inline-flex shrink-0">
      <span className={cn("relative flex items-center justify-center rounded-full", dims, look ? BG[look.item_id] ?? "bg-mint" : "bg-mint")}>
        {avatar}
        {clothes && <span className={cn("absolute -top-[30%] left-1/2 -translate-x-1/2", small)} aria-hidden>{clothes.store_items?.emoji}</span>}
        {acc && <span className={cn("absolute -bottom-1 -left-1", small)} aria-hidden>{acc.store_items?.emoji}</span>}
      </span>
      {pet && (
        <span className={cn("animate-float absolute -bottom-1 -right-3 flex items-center justify-center rounded-full border-2 border-card", size === "sm" ? "h-5 w-5 text-[10px]" : size === "md" ? "h-8 w-8 text-lg" : "h-12 w-12 text-3xl", pet.color || "bg-sky")} title={pet.nickname || pet.store_items?.name}>
          {pet.store_items?.emoji}
        </span>
      )}
    </span>
  );
}
