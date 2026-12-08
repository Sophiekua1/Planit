import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PRIORITIES, SIZES } from "@/lib/levels";
import { STATUSES, type Status } from "@/lib/task-views";
import type { ViewTask } from "@/components/planit/TaskViews";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Member = { id: string; avatar: string; display_name: string; username: string };
const sel = "h-10 w-full rounded-md border border-input bg-background px-2 text-sm";

export function TaskDetails({ task, members, onClose, onSaved, onDelete }: { task: ViewTask | null; members: Member[]; onClose: () => void; onSaved: () => void; onDelete: (id: string) => void }) {
  const [f, setF] = useState<ViewTask | null>(task);
  useEffect(() => setF(task), [task]);
  const set = (patch: Partial<ViewTask>) => setF((p) => (p ? { ...p, ...patch } : p));
  const save = useMutation({
    mutationFn: async () => {
      if (!f) return;
      const { error } = await supabase.from("tasks").update({
        title: f.title.trim(), notes: f.notes, status: f.status as Status, priority: f.priority, size: f.size,
        start_date: f.start_date || null, due_date: f.due_date || null, assignee_id: f.assignee_id || null,
      }).eq("id", f.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Task updated ✨"); onSaved(); onClose(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={!!task} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle>🛰️ Task details</DialogTitle>
          <DialogDescription>View and edit everything about this task.</DialogDescription>
        </DialogHeader>
        {f && (
          <form id="task-details" className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (f.title.trim()) save.mutate(); }}>
            <label className="block space-y-1 text-sm font-medium">Title<Input value={f.title} onChange={(e) => set({ title: e.target.value })} /></label>
            <label className="block space-y-1 text-sm font-medium">Notes<Textarea rows={4} value={f.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Add details…" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-medium">Status<select className={sel} value={f.status} onChange={(e) => set({ status: e.target.value })}>{STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
              <label className="space-y-1 text-sm font-medium">Assigned to<select className={sel} value={f.assignee_id ?? ""} onChange={(e) => set({ assignee_id: e.target.value || null })}><option value="">Unassigned</option>{f.assignee_id && !members.some((m) => m.id === f.assignee_id) && <option value={f.assignee_id}>Current assignee</option>}{members.map((m) => <option key={m.id} value={m.id}>{m.avatar} {m.display_name || m.username}</option>)}</select></label>
              <label className="space-y-1 text-sm font-medium">Priority<select className={sel} value={f.priority} onChange={(e) => set({ priority: e.target.value })}><option value="">No priority</option>{PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.label}</option>)}</select></label>
              <label className="space-y-1 text-sm font-medium">Size<select className={sel} value={f.size} onChange={(e) => set({ size: e.target.value })}><option value="">No size</option>{SIZES.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.label}</option>)}</select></label>
              <label className="space-y-1 text-sm font-medium">Start<Input type="date" value={f.start_date ?? ""} max={f.due_date || undefined} onChange={(e) => set({ start_date: e.target.value || null })} /></label>
              <label className="space-y-1 text-sm font-medium">Due<Input type="date" value={f.due_date ?? ""} min={f.start_date || undefined} onChange={(e) => set({ due_date: e.target.value || null })} /></label>
            </div>
            {f.jira_url && f.jira_key && <p className="text-sm">From Jira: <a href={f.jira_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">{f.jira_key}</a></p>}
          </form>
        )}
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="ghost" className="text-destructive" onClick={() => { if (task) { onDelete(task.id); onClose(); } }}>Delete</Button>
          <Button type="submit" form="task-details" disabled={save.isPending || !f?.title.trim()} className="rounded-full bg-gradient-primary">Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
