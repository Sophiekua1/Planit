import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/planit-queries";
import { WEEKLY_TOP_BONUS, WEEKLY_TOP_COUNT } from "@/lib/levels";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

/**
 * Weekly leaderboard shown on /rewards.
 * Rows come from the `leaderboard()` DB function, which only returns the user, their friends,
 * and — when the user has opted in — other players who also joined the public board.
 */
export function Leaderboard() {
  const qc = useQueryClient();
  const { data: me } = useQuery(profileQuery);
  const board = useQuery({
    queryKey: ["leaderboard"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("leaderboard");
      if (error) throw error;
      return data;
    },
  });
  // Opt in/out of the public board; only this column is client-updatable (column grant).
  const toggle = useMutation({
    mutationFn: async (on: boolean) => {
      const { error } = await supabase.from("profiles").update({ public_leaderboard: on }).eq("id", me?.id ?? "");
      if (error) throw error;
    },
    onSuccess: (_d, on) => {
      void qc.invalidateQueries({ queryKey: ["profile"] });
      void qc.invalidateQueries({ queryKey: ["leaderboard"] });
      toast.success(on ? "You joined the public leaderboard 🌍" : "Only your friends can see you now 🔒");
    },
    onError: () => toast.error("Couldn't change that setting. Please try again."),
  });
  const rows = board.data ?? [];
  const isPublic = me?.public_leaderboard ?? false;

  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft" aria-labelledby="board-title">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 id="board-title" className="text-xl font-semibold">This week's leaderboard 🏁</h2>
          <p className="text-sm text-muted-foreground">Top {WEEKLY_TOP_COUNT} on Sunday night get +{WEEKLY_TOP_BONUS} bonus points. Resets every Monday.</p>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium">
          <Switch checked={isPublic} disabled={!me || toggle.isPending} onCheckedChange={(v) => toggle.mutate(v)} aria-describedby="board-help" />
          Public
        </label>
      </div>
      <p id="board-help" className="mt-1 text-xs text-muted-foreground">
        {isPublic ? "You see and appear to everyone who joined the public board." : "Showing you and your friends only. Turn on Public to compete with everyone who joined."}
      </p>
      {board.isError ? (
        <p className="mt-4 text-sm text-destructive">The leaderboard didn't load. Try refreshing.</p>
      ) : (
        <ol className="mt-4 space-y-1.5">
          {rows.map((r, i) => (
            <li key={r.id} className={cn("grid grid-cols-[2rem_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-2xl px-2 py-1.5", r.id === me?.id ? "bg-accent" : i < WEEKLY_TOP_COUNT ? "bg-sun/40" : "")}>
              <span className="text-center font-semibold">{i < WEEKLY_TOP_COUNT && r.week_points > 0 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky" aria-hidden="true">{r.avatar}</span>
              <span className="min-w-0 truncate text-sm font-semibold">
                {r.display_name || r.username}
                {r.id === me?.id ? " (you)" : r.is_friend ? "" : " · public"}
              </span>
              <span className="text-sm font-semibold">{r.week_points} pts</span>
            </li>
          ))}
          {rows.length <= 1 && !board.isLoading && <li className="text-sm text-muted-foreground">Add friends or join the public board to see others here.</li>}
        </ol>
      )}
    </section>
  );
}
