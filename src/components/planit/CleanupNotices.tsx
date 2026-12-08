import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

/** Shows unseen notes about tasks that were removed automatically for being old. */
export function CleanupNotices() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["cleanup-notices"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cleanup_notices").select("id, planner_name, removed, created_at").eq("seen", false).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
  });
  const dismiss = useMutation({
    mutationFn: async (ids: string[]) => { const { error } = await supabase.from("cleanup_notices").update({ seen: true }).in("id", ids); if (error) throw error; },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["cleanup-notices"] }),
  });
  if (!data.length) return null;
  const total = data.reduce((n, d) => n + d.removed, 0);
  const names = [...new Set(data.map((d) => d.planner_name))].join(", ");
  return (
    <div role="status" className="animate-pop mb-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-sun/70 p-3 shadow-soft">
      <span className="text-2xl" aria-hidden>🧹</span>
      <p className="text-sm"><b>{total} old task{total === 1 ? "" : "s"}</b> floated off into space after 40 days{names ? ` (${names})` : ""}. Your points are safe ✨</p>
      <button type="button" onClick={() => dismiss.mutate(data.map((d) => d.id))} aria-label="Dismiss clean-up notice" className="rounded-full p-1 hover:bg-card"><X className="h-4 w-4" /></button>
    </div>
  );
}
