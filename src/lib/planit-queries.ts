import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export async function currentUserId() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Not signed in");
  return data.user.id;
}

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: async () => {
    const id = await currentUserId();
    const { data, error } = await supabase.from("profiles").select("*").eq("id", id).single();
    if (error) throw error;
    return data;
  },
});

export const plannersQuery = queryOptions({
  queryKey: ["planners"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("planners")
      .select("*, planner_members(count), tasks(id, completed)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const plannerQuery = (id: string) =>
  queryOptions({
    queryKey: ["planner", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("planners").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const membersQuery = (id: string) =>
  queryOptions({
    queryKey: ["members", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("planner_members")
        .select("user_id, profiles(id, username, display_name, avatar)")
        .eq("planner_id", id);
      if (error) throw error;
      return data.flatMap((m) => (m.profiles ? [m.profiles] : []));
    },
  });

export const tasksQuery = (id: string) =>
  queryOptions({
    queryKey: ["tasks", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("planner_id", id)
        .order("completed")
        .order("due_date", { ascending: true, nullsFirst: false })
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

export const upcomingQuery = queryOptions({
  queryKey: ["tasks", "upcoming"],
  queryFn: async () => {
    const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from("tasks")
      .select("id, title, due_date, remind_at, priority, size, planner_id, assignee_id, planners(name, emoji, mode)")
      .eq("completed", false)
      .lte("due_date", soon)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(100);
    if (error) throw error;
    return data;
  },
  refetchInterval: 60_000,
});

export const combinedQuery = queryOptions({
  queryKey: ["tasks", "combined"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("tasks")
      .select("id, title, notes, due_date, remind_at, priority, size, completed, status, start_date, assignee_id, planner_id, parent_id, jira_key, jira_url, planners!inner(name, emoji, category, subcategory)")
      .in("planners.category", ["work", "daily"])
      .order("completed")
      .order("due_date", { ascending: true, nullsFirst: false })
      .order("created_at")
      .limit(1000);
    if (error) throw error;
    return data;
  },
});

export const storeQuery = queryOptions({
  queryKey: ["store"],
  queryFn: async () => {
    const { data, error } = await supabase.from("store_items").select("*").order("sort");
    if (error) throw error;
    return data;
  },
  staleTime: 5 * 60_000,
});

export const myItemsQuery = queryOptions({
  queryKey: ["my-items"],
  queryFn: async () => {
    const id = await currentUserId();
    const { data, error } = await supabase.from("user_items").select("*, store_items(*)").eq("user_id", id);
    if (error) throw error;
    return data;
  },
});

export const friendsQuery = queryOptions({
  queryKey: ["friends"],
  queryFn: async () => {
    const me = await currentUserId();
    const { data, error } = await supabase
      .from("friendships")
      .select("id, status, requester_id, addressee_id, created_at, requester:profiles!friendships_requester_id_fkey(id, username, display_name, avatar, points, tasks_completed), addressee:profiles!friendships_addressee_id_fkey(id, username, display_name, avatar, points, tasks_completed)");
    if (error) throw error;
    return data.flatMap((f) => {
      const other = f.requester_id === me ? f.addressee : f.requester;
      if (!other) return [];
      return [{ id: f.id, status: f.status, incoming: f.addressee_id === me, friend: other }];
    });
  },
  refetchInterval: 60_000,
});

export const activityQuery = queryOptions({
  queryKey: ["activity"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("activity")
      .select("id, kind, detail, created_at, user_id, profiles(username, display_name, avatar)")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return data;
  },
  refetchInterval: 60_000,
});

export const plantsGrownQuery = queryOptions({
  queryKey: ["plants-grown"],
  queryFn: async () => {
    const me = await currentUserId();
    const { data, error } = await supabase.from("plants_grown").select("*").eq("user_id", me).order("grown_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});
