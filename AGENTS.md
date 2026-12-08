<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## planit rules
- Visibility of planners/tasks is enforced by RLS via `is_planner_member`; the UI never filters for privacy. Why: only crew members may ever see a planner.
- Points and completed counts change only in the `task_points` DB trigger (profiles.points is not client-updatable). Why: prevents point cheating.
- Journey worlds/items (levels), stickers and planner categories live in `src/lib/levels.ts` (tested in src/test/levels.test.ts). Why: one source for game rules.
- Signed-in pages live under `src/routes/_authenticated/` (ssr:false) and read data with the browser Supabase client + React Query keys in `src/lib/planit-queries.ts`. Why: session is in localStorage.
- Coins and activity rows are created only by the `award_coins` DB trigger; sticker/world thresholds there must match `src/lib/levels.ts` (a test asserts the TS side). Purchases/equips go through `buy_item`/`set_equipped` RPCs. Why: coins can't be forged from the browser.
- Friend visibility uses `are_friends()` in RLS; activity is visible to self + accepted friends only.
- Jira task conversion lives in `src/lib/jira-import.ts` and flattens provider rich text to plain notes. Why: one tested mapping keeps provider content out of HTML rendering.
- Jira import UI is removed by user request (server code/callback kept dormant; imported tasks keep their Jira link).
- Personal Jira OAuth uses authenticated server functions and a single-use, user-bound state; only encrypted tokens live in server-only tables. Why: each user must import with their own authorized account without exposing credentials.
- Jira task imports use the caller's RLS client and a unique planner/site/issue index; they start incomplete and never sync changes back. Why: crew privacy, safe retries, and local rewards remain enforced by existing database rules.
- The combined overview (`/combined`) shows Work or Daily life planners, one type at a time (never mixed, never Travel); its filter/grouping rules live in `src/lib/combined.ts` (tested). Why: Travel stays separate by product decision.
- Tasks carry priority (low/medium/high) and size (small/medium/large) from `src/lib/levels.ts`; the old `category` column is deprecated. Task status (todo/in_progress/done) and `completed` are kept in sync by the `a_sync_task_status` trigger, which runs before `tasks_points`. Why: points still hinge on `completed`. Board/week placement rules and week length (Work = Mon–Fri, Daily life/Travel = full week, via `weekLength`) live in `src/lib/task-views.ts` (tested); overviews reuse the same Board/Week views. Travel planners show only the day-by-day `Itinerary` view (no board).
- New tasks in a solo planner are auto-assigned to its only member by the `auto_assign_solo_task` DB trigger. Why: covers manual adds and Jira imports in one place.
- Team garden growth is derived client-side from planner tasks via `plantState` in `src/lib/levels.ts` (tested); `planners.mode` is solo|team. Why: no extra state to keep in sync.
- Completing a planner goes through the `complete_planner` RPC (owner only): it saves a `plants_grown` row per crew member for team planners (stage computed server-side) then deletes the planner. Plant types (5, random `planners.plant_type`) and plant stickers live in `src/lib/levels.ts`; plant stickers award 5 coins once each via the `plant_sticker_coins` trigger (thresholds must match levels.ts). Why: plants can't be forged from the browser.
- Planner pages subscribe to realtime `tasks` changes filtered by planner_id (RLS limits delivery to crew) and toast crew updates. Why: group members see each other's changes live.
- Sub-tasks are ordinary `tasks` rows with `parent_id` (cascade delete); views show only top-level tasks and render sub-tasks as collapsible mini-cards via `subtaskMap` in TaskViews. Why: they inherit crew RLS, points and realtime for free.
- Clients may UPDATE only profiles(display_name, username, avatar) and user_items(nickname, color) via column grants; coins/points/equip change only through triggers and RPCs. Why: table-wide UPDATE let users edit their own coins.
- Finished tasks (completed_at > 40 days, no unfinished sub-tasks) are deleted daily by the `cleanup_old_tasks` pg_cron job, which writes `cleanup_notices` per crew member shown by CleanupNotices. Why: auto-tidy without losing points (no delete trigger on points).
