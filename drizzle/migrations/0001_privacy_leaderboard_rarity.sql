-- Profile visibility: self, any friendship (pending or accepted), or a shared planner.
CREATE OR REPLACE FUNCTION public.can_see_profile(_viewer uuid, _target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _viewer = _target
    OR EXISTS (SELECT 1 FROM friendships f WHERE (f.requester_id = _viewer AND f.addressee_id = _target) OR (f.requester_id = _target AND f.addressee_id = _viewer))
    OR EXISTS (SELECT 1 FROM planner_members a JOIN planner_members b ON a.planner_id = b.planner_id WHERE a.user_id = _viewer AND b.user_id = _target)
$$;
REVOKE EXECUTE ON FUNCTION public.can_see_profile(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_see_profile(uuid, uuid) TO authenticated, service_role;

DROP POLICY "read profiles" ON public.profiles;
CREATE POLICY "read visible profiles" ON public.profiles FOR SELECT TO authenticated USING (public.can_see_profile(auth.uid(), id));
DROP POLICY "signed in read items" ON public.user_items;
CREATE POLICY "read visible items" ON public.user_items FOR SELECT TO authenticated USING (public.can_see_profile(auth.uid(), user_id));

-- Public leaderboard opt-in (user editable) and weekly points (trigger-only).
ALTER TABLE public.profiles ADD COLUMN public_leaderboard boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN week_points integer NOT NULL DEFAULT 0;
GRANT UPDATE (public_leaderboard) ON public.profiles TO authenticated;

-- Exact-username lookup for friend requests; returns public card fields only.
CREATE OR REPLACE FUNCTION public.find_profile(_username text)
RETURNS TABLE (id uuid, username text, display_name text, avatar text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.username, p.display_name, p.avatar FROM profiles p
  WHERE auth.uid() IS NOT NULL AND p.username = lower(trim(_username)) LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.find_profile(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.find_profile(text) TO authenticated;

-- Crew: owners may only add themselves or accepted friends.
DROP POLICY "owner adds members" ON public.planner_members;
CREATE POLICY "owner adds friends" ON public.planner_members FOR INSERT TO authenticated
  WITH CHECK (public.is_planner_owner(planner_id, auth.uid()) AND (user_id = auth.uid() OR public.are_friends(user_id, auth.uid())));

-- Points trigger now also tracks this week's points.
CREATE OR REPLACE FUNCTION public.task_points() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.completed AND NOT OLD.completed THEN
      NEW.completed_by := auth.uid(); NEW.completed_at := now();
      UPDATE public.profiles SET points = points + 10, week_points = week_points + 10, tasks_completed = tasks_completed + 1 WHERE id = auth.uid();
    ELSIF OLD.completed AND NOT NEW.completed THEN
      UPDATE public.profiles SET points = greatest(points - 10, 0), week_points = greatest(week_points - 10, 0), tasks_completed = greatest(tasks_completed - 1, 0) WHERE id = OLD.completed_by;
      NEW.completed_by := NULL; NEW.completed_at := NULL;
    ELSE
      NEW.completed_by := OLD.completed_by; NEW.completed_at := OLD.completed_at;
    END IF;
  ELSIF TG_OP = 'INSERT' THEN
    NEW.completed := false; NEW.completed_by := NULL; NEW.completed_at := NULL;
  END IF;
  RETURN NEW;
END $$;

-- Leaderboard: me + accepted friends, plus other opted-in players only when I opted in too.
CREATE OR REPLACE FUNCTION public.leaderboard()
RETURNS TABLE (id uuid, username text, display_name text, avatar text, points integer, week_points integer, is_friend boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH me AS (SELECT p.id, p.public_leaderboard FROM profiles p WHERE p.id = auth.uid())
  SELECT p.id, p.username, p.display_name, p.avatar, p.points, p.week_points, are_friends(p.id, me.id)
  FROM profiles p, me
  WHERE p.id = me.id OR are_friends(p.id, me.id) OR (me.public_leaderboard AND p.public_leaderboard)
  ORDER BY p.week_points DESC, p.points DESC, p.username
  LIMIT 50
$$;
REVOKE EXECUTE ON FUNCTION public.leaderboard() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.leaderboard() TO authenticated;

-- Weekly: top 3 by week points (>0) get +5 points, then everyone's week resets.
CREATE OR REPLACE FUNCTION public.award_weekly_top3() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  WITH top AS (
    SELECT id FROM profiles WHERE week_points > 0 ORDER BY week_points DESC, id LIMIT 3
  ), up AS (
    UPDATE profiles p SET points = p.points + 5 FROM top WHERE p.id = top.id RETURNING p.id
  ), act AS (
    INSERT INTO activity (user_id, kind, detail) SELECT id, 'weekly', 'Top 3 this week (+5 points)' FROM up RETURNING 1
  )
  SELECT count(*) INTO n FROM act;
  UPDATE profiles SET week_points = 0 WHERE week_points <> 0;
  RETURN n;
END $$;
REVOKE EXECUTE ON FUNCTION public.award_weekly_top3() FROM public, anon, authenticated;

-- Store rarity: rarer tiers must cost more (ranges mirrored in src/lib/levels.ts).
ALTER TABLE public.store_items ADD COLUMN rarity text NOT NULL DEFAULT 'common';
UPDATE public.store_items s SET rarity = v.r, price = v.p FROM (VALUES
 ('bg-mint','common',5),('bg-sky','common',6),('bg-lilac','rare',12),('bg-sun','rare',14),('bg-peach','epic',25),
 ('bow','common',6),('cap','common',8),('scarf','rare',12),('helmet','rare',15),('tophat','epic',22),('crown','legendary',40),
 ('flower','common',5),('balloon','common',7),('shades','rare',12),('telescope','epic',22),('wand','legendary',38),
 ('pet-cat','rare',15),('pet-dog','rare',15),('pet-bunny','rare',18),('pet-alien','epic',28),('pet-octo','epic',30),('pet-ufo','legendary',45),('pet-dragon','legendary',60)
) AS v(id, r, p) WHERE s.id = v.id;
ALTER TABLE public.store_items ADD CONSTRAINT store_items_rarity_price CHECK (
  (rarity = 'common' AND price BETWEEN 1 AND 9) OR (rarity = 'rare' AND price BETWEEN 10 AND 19)
  OR (rarity = 'epic' AND price BETWEEN 20 AND 34) OR (rarity = 'legendary' AND price >= 35));

SELECT cron.schedule('weekly-top3-bonus', '7 0 * * 1', $$SELECT public.award_weekly_top3();$$);