SET ROLE postgres;

CREATE TABLE IF NOT EXISTS public.focus_items (
  id           uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      uuid        REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  lead_id      uuid        REFERENCES public.leads(id) ON DELETE CASCADE NOT NULL,
  signal_type  text        NOT NULL,
  title        text        NOT NULL,
  explanation  text        NOT NULL,
  action_label text        NOT NULL,
  action_type  text        NOT NULL,  -- send_email | call | review_draft | schedule | update_status
  priority     int         DEFAULT 2, -- 1=urgent, 2=high, 3=normal
  expires_at   timestamptz,
  resolved_at  timestamptz,
  created_at   timestamptz DEFAULT now()
);

GRANT ALL ON public.focus_items TO postgres, anon, authenticated, service_role;
ALTER TABLE public.focus_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own focus items" ON public.focus_items FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own focus items" ON public.focus_items FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Service inserts focus items" ON public.focus_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Service deletes focus items" ON public.focus_items FOR DELETE USING (true);
