SET ROLE postgres;

-- Departments
CREATE TABLE IF NOT EXISTS public.team_departments (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name        text NOT NULL,
  description text,
  manager_id  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  timestamptz DEFAULT now()
);

-- Add team columns to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role        text DEFAULT 'agent',
  ADD COLUMN IF NOT EXISTS department  text,
  ADD COLUMN IF NOT EXISTS status      text DEFAULT 'offline',
  ADD COLUMN IF NOT EXISTS last_active timestamptz DEFAULT now(),
  ADD COLUMN IF NOT EXISTS is_active   boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS phone       text;

-- Invitations
CREATE TABLE IF NOT EXISTS public.team_invitations (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  email       text NOT NULL,
  first_name  text,
  last_name   text,
  role        text DEFAULT 'agent',
  department  text,
  invited_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  message     text,
  status      text DEFAULT 'pending',
  expires_at  timestamptz DEFAULT (now() + interval '7 days'),
  created_at  timestamptz DEFAULT now()
);

-- Activity log
CREATE TABLE IF NOT EXISTS public.team_activity (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  action      text NOT NULL,
  object_type text,
  object_id   text,
  object_name text,
  created_at  timestamptz DEFAULT now()
);

-- RLS
GRANT ALL ON public.team_departments TO postgres, anon, authenticated, service_role;
GRANT ALL ON public.team_invitations TO postgres, anon, authenticated, service_role;
GRANT ALL ON public.team_activity    TO postgres, anon, authenticated, service_role;

ALTER TABLE public.team_departments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invitations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_activity     ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth users see departments"    ON public.team_departments  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users see invitations"    ON public.team_invitations  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users manage invitations" ON public.team_invitations  FOR ALL    USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Auth users see activity"       ON public.team_activity     FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Service inserts activity"      ON public.team_activity     FOR INSERT WITH CHECK (true);
