ALTER TABLE public.business_profiles ALTER COLUMN sells DROP NOT NULL;
CREATE TABLE public.security_answers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  question text NOT NULL,
  answer_hash text NOT NULL,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.security_answers FROM anon, authenticated;
GRANT ALL ON public.security_answers TO service_role;
ALTER TABLE public.security_answers ENABLE ROW LEVEL SECURITY;