CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  display_name text NOT NULL DEFAULT '',
  avatar text NOT NULL DEFAULT '🪐',
  points integer NOT NULL DEFAULT 0,
  tasks_completed integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  coins integer NOT NULL DEFAULT 0,
  best_tasks integer NOT NULL DEFAULT 0,
  best_points integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (username, display_name, avatar) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE base text; uname text; n int := 0;
BEGIN
  base := lower(regexp_replace(coalesce(NEW.raw_user_meta_data->>'username', split_part(NEW.email,'@',1), 'astro'), '[^a-zA-Z0-9_]', '', 'g'));
  IF base = '' THEN base := 'astro'; END IF;
  uname := base;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = uname) LOOP
    n := n + 1; uname := base || n::text;
  END LOOP;
  INSERT INTO public.profiles (id, username, display_name)
  VALUES (NEW.id, uname, coalesce(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', uname));
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.planners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'daily',
  subcategory text NOT NULL DEFAULT '',
  emoji text NOT NULL DEFAULT '🪐',
  created_at timestamptz NOT NULL DEFAULT now(),
  mode text NOT NULL DEFAULT 'solo' CHECK (mode IN ('solo', 'team')),
  plant_type integer NOT NULL DEFAULT floor(random()*5)::int
);
CREATE INDEX planners_owner_idx ON public.planners(owner_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.planners TO authenticated;
GRANT ALL ON public.planners TO service_role;

CREATE TABLE public.planner_members (
  planner_id uuid NOT NULL REFERENCES public.planners(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (planner_id, user_id)
);
CREATE INDEX planner_members_user_idx ON public.planner_members(user_id);
GRANT SELECT, INSERT, DELETE ON public.planner_members TO authenticated;
GRANT ALL ON public.planner_members TO service_role;

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  planner_id uuid NOT NULL REFERENCES public.planners(id) ON DELETE CASCADE,
  title text NOT NULL,
  notes text NOT NULL DEFAULT '',
  due_date date,
  assignee_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  completed boolean NOT NULL DEFAULT false,
  completed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  completed_at timestamptz,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  category text NOT NULL DEFAULT '',
  remind_at timestamptz,
  jira_site_id text, jira_issue_id text, jira_key text, jira_url text,
  status text NOT NULL DEFAULT 'todo',
  start_date date,
  priority text NOT NULL DEFAULT '' CHECK (priority IN ('', 'low', 'medium', 'high')),
  size text NOT NULL DEFAULT '' CHECK (size IN ('', 'small', 'medium', 'large')),
  parent_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE,
  CONSTRAINT tasks_status_check CHECK (status IN ('todo','in_progress','done')),
  CONSTRAINT tasks_jira_source_complete CHECK ((jira_issue_id IS NULL AND jira_site_id IS NULL AND jira_key IS NULL AND jira_url IS NULL) OR (jira_issue_id IS NOT NULL AND jira_site_id IS NOT NULL AND jira_key IS NOT NULL AND jira_url IS NOT NULL))
);
CREATE INDEX tasks_planner_idx ON public.tasks(planner_id);
CREATE INDEX tasks_assignee_idx ON public.tasks(assignee_id);
CREATE INDEX tasks_completed_by_idx ON public.tasks(completed_by);
CREATE INDEX tasks_due_idx ON public.tasks(due_date) WHERE completed = false;
CREATE INDEX tasks_remind_idx ON public.tasks(remind_at) WHERE completed = false;
CREATE INDEX tasks_parent_id_idx ON public.tasks(parent_id);
CREATE UNIQUE INDEX tasks_jira_source_unique ON public.tasks (planner_id, jira_site_id, jira_issue_id) WHERE jira_issue_id IS NOT NULL;
COMMENT ON COLUMN public.tasks.category IS 'DEPRECATED: replaced by priority and size';
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;

CREATE OR REPLACE FUNCTION public.is_planner_member(_planner uuid, _user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.planner_members WHERE planner_id = _planner AND user_id = _user)
$$;
CREATE OR REPLACE FUNCTION public.is_planner_owner(_planner uuid, _user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.planners WHERE id = _planner AND owner_id = _user)
$$;
REVOKE EXECUTE ON FUNCTION public.is_planner_member(uuid, uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.is_planner_owner(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_planner_member(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_planner_owner(uuid, uuid) TO authenticated, service_role;

ALTER TABLE public.planners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read planners" ON public.planners FOR SELECT TO authenticated USING (owner_id = auth.uid() OR public.is_planner_member(id, auth.uid()));
CREATE POLICY "create own planners" ON public.planners FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "owner updates planner" ON public.planners FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "owner deletes planner" ON public.planners FOR DELETE TO authenticated USING (owner_id = auth.uid());

ALTER TABLE public.planner_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read members" ON public.planner_members FOR SELECT TO authenticated USING (public.is_planner_member(planner_id, auth.uid()));
CREATE POLICY "owner adds members" ON public.planner_members FOR INSERT TO authenticated WITH CHECK (public.is_planner_owner(planner_id, auth.uid()));
CREATE POLICY "owner removes or self leaves" ON public.planner_members FOR DELETE TO authenticated USING (public.is_planner_owner(planner_id, auth.uid()) OR user_id = auth.uid());

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read tasks" ON public.tasks FOR SELECT TO authenticated USING (public.is_planner_member(planner_id, auth.uid()));
CREATE POLICY "members add tasks" ON public.tasks FOR INSERT TO authenticated WITH CHECK (public.is_planner_member(planner_id, auth.uid()) AND (assignee_id IS NULL OR public.is_planner_member(planner_id, assignee_id)));
CREATE POLICY "members update tasks" ON public.tasks FOR UPDATE TO authenticated USING (public.is_planner_member(planner_id, auth.uid())) WITH CHECK (public.is_planner_member(planner_id, auth.uid()) AND (assignee_id IS NULL OR public.is_planner_member(planner_id, assignee_id)));
CREATE POLICY "members delete tasks" ON public.tasks FOR DELETE TO authenticated USING (public.is_planner_member(planner_id, auth.uid()));

CREATE OR REPLACE FUNCTION public.add_owner_member() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.planner_members (planner_id, user_id) VALUES (NEW.id, NEW.owner_id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER planner_owner_member AFTER INSERT ON public.planners FOR EACH ROW EXECUTE FUNCTION public.add_owner_member();

CREATE OR REPLACE FUNCTION public.task_points() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.completed AND NOT OLD.completed THEN
      NEW.completed_by := auth.uid(); NEW.completed_at := now();
      UPDATE public.profiles SET points = points + 10, tasks_completed = tasks_completed + 1 WHERE id = auth.uid();
    ELSIF OLD.completed AND NOT NEW.completed THEN
      UPDATE public.profiles SET points = greatest(points - 10, 0), tasks_completed = greatest(tasks_completed - 1, 0) WHERE id = OLD.completed_by;
      NEW.completed_by := NULL; NEW.completed_at := NULL;
    ELSE
      NEW.completed_by := OLD.completed_by; NEW.completed_at := OLD.completed_at;
    END IF;
  ELSIF TG_OP = 'INSERT' THEN
    NEW.completed := false; NEW.completed_by := NULL; NEW.completed_at := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER tasks_points BEFORE INSERT OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.task_points();

CREATE TABLE public.store_items (
  id text PRIMARY KEY,
  name text NOT NULL,
  emoji text NOT NULL,
  kind text NOT NULL,
  price integer NOT NULL,
  sort integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.store_items TO authenticated;
GRANT ALL ON public.store_items TO service_role;
ALTER TABLE public.store_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone signed in reads store" ON public.store_items FOR SELECT TO authenticated USING (true);

INSERT INTO public.store_items (id, name, emoji, kind, price, sort) VALUES
 ('bg-mint','Mint nebula','🟢','avatar',5,1),('bg-sky','Sky orbit','🔵','avatar',5,2),('bg-lilac','Lilac galaxy','🟣','avatar',8,3),('bg-sun','Sunny star','🟡','avatar',8,4),('bg-peach','Peach comet','🟠','avatar',10,5),
 ('helmet','Space helmet','🪖','clothes',10,1),('crown','Star crown','👑','clothes',20,2),('tophat','Top hat','🎩','clothes',12,3),('cap','Comet cap','🧢','clothes',8,4),('bow','Ribbon bow','🎀','clothes',6,5),('scarf','Cosy scarf','🧣','clothes',10,6),
 ('shades','Star shades','🕶️','accessory',8,1),('balloon','Planet balloon','🎈','accessory',6,2),('wand','Star wand','🪄','accessory',15,3),('flower','Moon flower','🌸','accessory',5,4),('telescope','Pocket telescope','🔭','accessory',12,5),
 ('pet-cat','Moon cat','🐱','pet',15,1),('pet-dog','Rocket pup','🐶','pet',15,2),('pet-bunny','Lunar bunny','🐰','pet',18,3),('pet-alien','Baby alien','👽','pet',25,4),('pet-octo','Squidgy','🐙','pet',25,5),('pet-dragon','Cloud dragon','🐲','pet',40,6),('pet-ufo','Mini UFO','🛸','pet',30,7);

CREATE TABLE public.user_items (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_id text NOT NULL REFERENCES public.store_items(id) ON DELETE CASCADE,
  equipped boolean NOT NULL DEFAULT false,
  nickname text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT '',
  bought_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);
CREATE INDEX user_items_item_idx ON public.user_items(item_id);
GRANT SELECT ON public.user_items TO authenticated;
GRANT UPDATE (nickname, color) ON public.user_items TO authenticated;
GRANT ALL ON public.user_items TO service_role;
ALTER TABLE public.user_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read items" ON public.user_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "customise own items" ON public.user_items FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.buy_item(_item text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cost int; have int;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT price INTO cost FROM store_items WHERE id = _item;
  IF cost IS NULL THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF EXISTS (SELECT 1 FROM user_items WHERE user_id = auth.uid() AND item_id = _item) THEN RAISE EXCEPTION 'You already own this'; END IF;
  SELECT coins INTO have FROM profiles WHERE id = auth.uid() FOR UPDATE;
  IF have < cost THEN RAISE EXCEPTION 'Not enough coins'; END IF;
  UPDATE profiles SET coins = coins - cost WHERE id = auth.uid();
  INSERT INTO user_items (user_id, item_id) VALUES (auth.uid(), _item);
  RETURN have - cost;
END $$;

CREATE OR REPLACE FUNCTION public.set_equipped(_item text, _on boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT s.kind INTO k FROM user_items u JOIN store_items s ON s.id = u.item_id WHERE u.user_id = auth.uid() AND u.item_id = _item;
  IF k IS NULL THEN RAISE EXCEPTION 'You do not own this'; END IF;
  IF _on THEN
    UPDATE user_items u SET equipped = false FROM store_items s WHERE s.id = u.item_id AND u.user_id = auth.uid() AND s.kind = k;
  END IF;
  UPDATE user_items SET equipped = _on WHERE user_id = auth.uid() AND item_id = _item;
END $$;
REVOKE EXECUTE ON FUNCTION public.buy_item(text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.set_equipped(text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.buy_item(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_equipped(text, boolean) TO authenticated;

CREATE TABLE public.friendships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  addressee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (requester_id, addressee_id),
  CHECK (requester_id <> addressee_id),
  CHECK (status IN ('pending','accepted'))
);
CREATE UNIQUE INDEX friendships_pair_idx ON public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
CREATE INDEX friendships_addressee_idx ON public.friendships(addressee_id);
GRANT SELECT, INSERT, DELETE ON public.friendships TO authenticated;
GRANT UPDATE (status) ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "see own friendships" ON public.friendships FOR SELECT TO authenticated USING (auth.uid() IN (requester_id, addressee_id));
CREATE POLICY "send requests" ON public.friendships FOR INSERT TO authenticated WITH CHECK (requester_id = auth.uid() AND status = 'pending');
CREATE POLICY "accept requests" ON public.friendships FOR UPDATE TO authenticated USING (addressee_id = auth.uid()) WITH CHECK (addressee_id = auth.uid() AND status = 'accepted');
CREATE POLICY "remove friendships" ON public.friendships FOR DELETE TO authenticated USING (auth.uid() IN (requester_id, addressee_id));

CREATE OR REPLACE FUNCTION public.are_friends(_a uuid, _b uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.friendships WHERE status = 'accepted' AND ((requester_id = _a AND addressee_id = _b) OR (requester_id = _b AND addressee_id = _a)))
$$;
REVOKE EXECUTE ON FUNCTION public.are_friends(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.are_friends(uuid, uuid) TO authenticated, service_role;

CREATE TABLE public.activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL,
  detail text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_user_idx ON public.activity(user_id, created_at DESC);
GRANT SELECT ON public.activity TO authenticated;
GRANT ALL ON public.activity TO service_role;
ALTER TABLE public.activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "see own and friends activity" ON public.activity FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.are_friends(user_id, auth.uid()));

CREATE OR REPLACE FUNCTION public.award_coins() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE stickers int[] := ARRAY[1,5,10,25,50,75,100,200]; worlds int[] := ARRAY[70,150,240,340,450];
  wnames text[] := ARRAY['The Moon','Mars','Saturn','Neptune','Starlight Galaxy'];
  snames text[] := ARRAY['First Launch','Star Collector','Moon Walker','Comet Chaser','Ringmaster','Alien Pal','Galaxy Hero','Legend of Orbit'];
  i int; bonus int := 0;
BEGIN
  IF NEW.tasks_completed > OLD.best_tasks THEN
    FOR i IN 1..array_length(stickers,1) LOOP
      IF stickers[i] > OLD.best_tasks AND stickers[i] <= NEW.tasks_completed THEN
        bonus := bonus + 5;
        INSERT INTO activity (user_id, kind, detail) VALUES (NEW.id, 'sticker', snames[i]);
      END IF;
    END LOOP;
    NEW.best_tasks := NEW.tasks_completed;
  END IF;
  IF NEW.points > OLD.best_points THEN
    FOR i IN 1..array_length(worlds,1) LOOP
      IF worlds[i] > OLD.best_points AND worlds[i] <= NEW.points THEN
        bonus := bonus + 15;
        INSERT INTO activity (user_id, kind, detail) VALUES (NEW.id, 'level', wnames[i]);
      END IF;
    END LOOP;
    NEW.best_points := NEW.points;
  END IF;
  NEW.coins := NEW.coins + bonus;
  RETURN NEW;
END $$;
CREATE TRIGGER profiles_award_coins BEFORE UPDATE OF points, tasks_completed ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.award_coins();

CREATE TABLE public.jira_connections (user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, tokens_ciphertext text NOT NULL, expires_at timestamptz NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.jira_connections TO service_role;
ALTER TABLE public.jira_connections ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.jira_oauth_states (state_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, target_origin text NOT NULL, expires_at timestamptz NOT NULL);
CREATE INDEX jira_oauth_states_user_idx ON public.jira_oauth_states(user_id);
GRANT ALL ON public.jira_oauth_states TO service_role;
ALTER TABLE public.jira_oauth_states ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.sync_task_status() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.completed THEN NEW.status := 'done'; ELSIF NEW.status = 'done' THEN NEW.completed := true; END IF;
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.completed := NEW.status = 'done';
  ELSIF NEW.completed IS DISTINCT FROM OLD.completed THEN
    NEW.status := CASE WHEN NEW.completed THEN 'done' ELSE 'todo' END;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER a_sync_task_status BEFORE INSERT OR UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.sync_task_status();

CREATE OR REPLACE FUNCTION public.auto_assign_solo_task()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE only_member uuid;
BEGIN
  IF NEW.assignee_id IS NULL THEN
    SELECT CASE WHEN count(*) = 1 THEN min(user_id::text)::uuid END INTO only_member
    FROM public.planner_members WHERE planner_id = NEW.planner_id;
    NEW.assignee_id := only_member;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.auto_assign_solo_task() FROM public, anon, authenticated;
CREATE TRIGGER auto_assign_solo_task BEFORE INSERT ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.auto_assign_solo_task();

CREATE TABLE public.plants_grown (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plant_type integer NOT NULL,
  stage integer NOT NULL,
  planner_name text NOT NULL DEFAULT '',
  grown_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX plants_grown_user_idx ON public.plants_grown(user_id);
GRANT SELECT ON public.plants_grown TO authenticated;
GRANT ALL ON public.plants_grown TO service_role;
ALTER TABLE public.plants_grown ENABLE ROW LEVEL SECURITY;
CREATE POLICY "see own and friends plants" ON public.plants_grown FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.are_friends(user_id, auth.uid()));

CREATE OR REPLACE FUNCTION public.complete_planner(_planner uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.planners; done int; overdue int; st int;
BEGIN
  SELECT * INTO p FROM public.planners WHERE id = _planner;
  IF p.id IS NULL OR p.owner_id <> auth.uid() THEN RAISE EXCEPTION 'Only the captain can complete this planner'; END IF;
  SELECT count(*) FILTER (WHERE completed), count(*) FILTER (WHERE NOT completed AND due_date < current_date)
    INTO done, overdue FROM public.tasks WHERE planner_id = _planner;
  st := greatest(0, least(6, done / 3 - overdue / 3));
  IF p.mode = 'team' THEN
    INSERT INTO public.plants_grown (user_id, plant_type, stage, planner_name)
      SELECT user_id, p.plant_type, st, p.name FROM public.planner_members WHERE planner_id = _planner;
  END IF;
  DELETE FROM public.planners WHERE id = _planner;
  RETURN st;
END $$;
REVOKE EXECUTE ON FUNCTION public.complete_planner(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.complete_planner(uuid) TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;

CREATE OR REPLACE FUNCTION public.plant_sticker_coins() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n int; full_n int; types_n int;
  had_first bool; had_moon bool; had_three bool; had_ten bool; had_all bool;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE stage >= 6), count(DISTINCT plant_type)
    INTO n, full_n, types_n FROM plants_grown WHERE user_id = NEW.user_id AND id <> NEW.id;
  had_first := n >= 1; had_moon := full_n >= 1; had_three := n >= 3; had_ten := n >= 10; had_all := types_n >= 5;
  SELECT count(*), count(*) FILTER (WHERE stage >= 6), count(DISTINCT plant_type)
    INTO n, full_n, types_n FROM plants_grown WHERE user_id = NEW.user_id;
  IF NOT had_first AND n >= 1 THEN UPDATE profiles SET coins = coins + 5 WHERE id = NEW.user_id; INSERT INTO activity (user_id, kind, detail) VALUES (NEW.user_id, 'sticker', 'First Harvest'); END IF;
  IF NOT had_moon AND full_n >= 1 THEN UPDATE profiles SET coins = coins + 5 WHERE id = NEW.user_id; INSERT INTO activity (user_id, kind, detail) VALUES (NEW.user_id, 'sticker', 'Moon Gardener'); END IF;
  IF NOT had_three AND n >= 3 THEN UPDATE profiles SET coins = coins + 5 WHERE id = NEW.user_id; INSERT INTO activity (user_id, kind, detail) VALUES (NEW.user_id, 'sticker', 'Green Crew'); END IF;
  IF NOT had_ten AND n >= 10 THEN UPDATE profiles SET coins = coins + 5 WHERE id = NEW.user_id; INSERT INTO activity (user_id, kind, detail) VALUES (NEW.user_id, 'sticker', 'Space Botanist'); END IF;
  IF NOT had_all AND types_n >= 5 THEN UPDATE profiles SET coins = coins + 5 WHERE id = NEW.user_id; INSERT INTO activity (user_id, kind, detail) VALUES (NEW.user_id, 'sticker', 'Cosmic Collector'); END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.plant_sticker_coins() FROM public, anon, authenticated;
CREATE TRIGGER plant_sticker_coins AFTER INSERT ON public.plants_grown FOR EACH ROW EXECUTE FUNCTION public.plant_sticker_coins();

CREATE TABLE public.suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 3 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX suggestions_user_idx ON public.suggestions(user_id);
GRANT SELECT, INSERT, DELETE ON public.suggestions TO authenticated;
GRANT ALL ON public.suggestions TO service_role;
ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read suggestions" ON public.suggestions FOR SELECT TO authenticated USING (true);
CREATE POLICY "post own suggestion" ON public.suggestions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "delete own suggestion" ON public.suggestions FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.suggestion_votes (
  suggestion_id uuid NOT NULL REFERENCES public.suggestions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (suggestion_id, user_id)
);
CREATE INDEX suggestion_votes_user_idx ON public.suggestion_votes(user_id);
GRANT SELECT, INSERT, DELETE ON public.suggestion_votes TO authenticated;
GRANT ALL ON public.suggestion_votes TO service_role;
ALTER TABLE public.suggestion_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read votes" ON public.suggestion_votes FOR SELECT TO authenticated USING (true);
CREATE POLICY "cast own vote" ON public.suggestion_votes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "remove own vote" ON public.suggestion_votes FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.cleanup_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  planner_name text NOT NULL DEFAULT '',
  removed integer NOT NULL DEFAULT 0,
  seen boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cleanup_notices_user_idx ON public.cleanup_notices(user_id);
GRANT SELECT ON public.cleanup_notices TO authenticated;
GRANT UPDATE (seen) ON public.cleanup_notices TO authenticated;
GRANT ALL ON public.cleanup_notices TO service_role;
ALTER TABLE public.cleanup_notices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "see own notices" ON public.cleanup_notices FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "dismiss own notices" ON public.cleanup_notices FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.cleanup_old_tasks() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE total int;
BEGIN
  WITH gone AS (
    DELETE FROM tasks t
    WHERE t.completed AND t.completed_at < now() - interval '40 days'
      AND NOT EXISTS (SELECT 1 FROM tasks c WHERE c.parent_id = t.id AND NOT c.completed)
    RETURNING t.planner_id
  ), per AS (
    SELECT planner_id, count(*) AS n FROM gone GROUP BY planner_id
  ), notes AS (
    INSERT INTO cleanup_notices (user_id, planner_name, removed)
    SELECT m.user_id, p.name, per.n FROM per
      JOIN planners p ON p.id = per.planner_id
      JOIN planner_members m ON m.planner_id = per.planner_id
    RETURNING removed
  )
  SELECT coalesce(sum(n), 0) INTO total FROM per;
  RETURN total;
END $$;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_tasks() FROM public, anon, authenticated;

CREATE EXTENSION IF NOT EXISTS pg_cron;