import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, UserPlus } from "lucide-react";
import { friendsQuery, profileQuery } from "@/lib/planit-queries";
import { Input } from "@/components/ui/input";

export type CrewProfile = { id: string; username: string; display_name: string; avatar: string };

/** Pick crew members from the user's accepted friends (non-friends cannot be added). */
export function CrewPicker({ exclude, onPick, disabled }: { exclude: string[]; onPick: (p: CrewProfile) => void; disabled?: boolean }) {
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => { const t = setTimeout(() => setTerm(text.trim().replace(/^@/, "").replace(/[^\p{L}\p{N}_ .-]/gu, "")), 250); return () => clearTimeout(t); }, [text]);
  const { data: me } = useQuery(profileQuery);
  const { data: friendships = [] } = useQuery(friendsQuery);
  const skip = new Set([...exclude, me?.id ?? ""]);
  const friends = friendships.filter((f) => f.status === "accepted").map((f) => f.friend).filter((f) => !skip.has(f.id));
  // Only accepted friends can join a crew (enforced by the "owner adds friends" policy); search filters that list locally.
  const t = term.toLowerCase();
  const found = friends.filter((f) => f.username.toLowerCase().includes(t) || (f.display_name ?? "").toLowerCase().includes(t));
  const friendIds = new Set(friends.map((f) => f.id));
  const list = term.length >= 1 ? found : friends.slice(0, 6);
  const pick = (p: CrewProfile) => { onPick(p); setText(""); };
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input value={text} disabled={disabled} onChange={(e) => setText(e.target.value)} placeholder="Search your friends" aria-label="Search friends" className="pl-8" />
      </div>
      <p className="text-xs font-semibold text-muted-foreground">{term.length >= 1 ? (found.length ? "Matching friends" : "No friends match — only friends can join a crew") : friends.length ? "✨ Your friends" : "Only friends can join a crew. Add friends on the Friends page first."}</p>
      {list.length > 0 && (
        <ul className="max-h-48 space-y-1 overflow-y-auto">
          {list.map((p) => (
            <li key={p.id}>
              <button type="button" disabled={disabled} onClick={() => pick(p)} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl p-1.5 text-left hover:bg-muted" aria-label={`Add ${p.username}`}>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky">{p.avatar}</span>
                <span className="min-w-0"><span className="block truncate text-sm font-semibold">{p.display_name || p.username}</span><span className="block truncate text-xs text-muted-foreground">@{p.username}{friendIds.has(p.id) ? " · friend" : ""}</span></span>
                <UserPlus className="h-4 w-4 text-primary" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
