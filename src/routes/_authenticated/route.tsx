import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CleanupNotices } from "@/components/planit/CleanupNotices";
import { MyAvatar } from "@/components/planit/AvatarBadge";
import { LevelUpCelebration } from "@/components/planit/Journey";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo, Stars } from "@/components/planit/Space";
import { friendsQuery, profileQuery } from "@/lib/planit-queries";
import { levelFor, type Level } from "@/lib/levels";
import { ReminderWatcher } from "@/components/planit/ReminderWatcher";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: AppLayout,
});

function AppLayout() {
  const { data: profile } = useQuery(profileQuery);
  const { data: links = [] } = useQuery(friendsQuery);
  const requests = links.filter((l) => l.status === "pending" && l.incoming).length;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const lvl = levelFor(profile?.points ?? 0);
  const [celebrate, setCelebrate] = useState<Level | null>(null);
  const prevPoints = useRef<number | null>(null);
  const prevCoins = useRef<number | null>(null);

  // React to points changes: new item toast, or blast-off animation on reaching a new world.
  useEffect(() => {
    if (profile == null) return;
    const pc = prevCoins.current;
    prevCoins.current = profile.coins;
    if (pc != null && profile.coins > pc) {
      const gained = profile.coins - pc;
      // Purchases lower coins; only rewards raise them.
      setTimeout(() => toast(`🪙 +${gained} coins earned!`, { description: "Spend them in the space store" }), 600);
    }
    const prev = prevPoints.current;
    prevPoints.current = profile.points;
    if (prev == null || profile.points <= prev) return;
    const before = levelFor(prev);
    const after = levelFor(profile.points);
    if (after.level > before.level) setCelebrate(after.current);
    else {
      const item = after.current.items[after.built - 1];
      toast.success(item ? `+10 pts · ${after.current.verb} built: ${item.emoji} ${item.name}` : "+10 points ✨");
    }
  }, [profile]);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="relative min-h-dvh">
      <Stars count={10} />
      <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4">
        <Link to="/planners"><Logo /></Link>
        <nav className="flex items-center gap-2">
          <Link to="/feedback" className="rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-card" aria-label="Feedback">💌 <span className="hidden sm:inline">Feedback</span></Link>
          <Link to="/friends" className="relative rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-card" aria-label={requests ? `Friends, ${requests} requests` : "Friends"}>👽 <span className="hidden sm:inline">Friends</span>{requests > 0 && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] text-destructive-foreground">{requests}</span>}</Link>
          <Link to="/rewards" className="rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-card">🏆 <span className="hidden sm:inline">Rewards</span></Link>
          <Link to="/store" className="rounded-full bg-sun px-3 py-1.5 text-sm font-semibold text-foreground hover:scale-105 transition-transform" aria-label={`Store, ${profile?.coins ?? 0} coins`}>🪙 {profile?.coins ?? 0}</Link>
          <Link
            to="/profile"
            aria-label="My profile"
            className="flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-sm font-semibold shadow-soft transition-transform hover:scale-105"
          >
            <span>{lvl.current.emoji}</span>
            <span className="hidden sm:inline">Lv {lvl.level}</span>
            <span className="text-primary">{profile?.points ?? 0} pts</span>
            <span className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-muted sm:block" aria-hidden>
              <span className="block h-full rounded-full bg-gradient-primary" style={{ width: `${lvl.progress * 100}%` }} />
            </span>
            <MyAvatar avatar={profile?.avatar ?? "🪐"} size="sm" />
          </Link>
          <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </nav>
      </header>
      <main className="relative z-10 mx-auto max-w-5xl px-4 pb-20">
        <CleanupNotices />
        <ReminderWatcher />
        <Outlet />
      </main>
      {celebrate && <LevelUpCelebration world={celebrate} onClose={() => setCelebrate(null)} />}
    </div>
  );
}
