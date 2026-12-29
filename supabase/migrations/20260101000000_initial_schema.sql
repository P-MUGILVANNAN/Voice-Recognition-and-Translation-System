-- VoiceBridge AI: Initial Database Schema, Indexes, Triggers, and Row Level Security

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. TRANSLATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_language TEXT NOT NULL,
  target_language TEXT NOT NULL,
  original_text TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  input_type TEXT NOT NULL CHECK (input_type IN ('voice', 'text')),
  character_count INTEGER NOT NULL CHECK (character_count >= 0),
  is_favourite BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_translations_user_created
  ON public.translations (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_translations_user_fav
  ON public.translations (user_id, is_favourite)
  WHERE is_favourite = true;

CREATE INDEX IF NOT EXISTS idx_translations_user_langs
  ON public.translations (user_id, source_language, target_language);

CREATE TRIGGER trg_translations_updated_at
  BEFORE UPDATE ON public.translations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. USER PREFERENCES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  default_source_language TEXT NOT NULL DEFAULT 'en',
  default_target_language TEXT NOT NULL DEFAULT 'ta',
  speech_rate DOUBLE PRECISION NOT NULL DEFAULT 1.0 CHECK (speech_rate >= 0.5 AND speech_rate <= 2.0),
  speech_pitch DOUBLE PRECISION NOT NULL DEFAULT 1.0 CHECK (speech_pitch >= 0.5 AND speech_pitch <= 2.0),
  speech_volume DOUBLE PRECISION NOT NULL DEFAULT 1.0 CHECK (speech_volume >= 0.0 AND speech_volume <= 1.0),
  auto_translate BOOLEAN NOT NULL DEFAULT true,
  save_history BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. CONVERSATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Conversation Session',
  person_a_language TEXT NOT NULL,
  person_b_language TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_created
  ON public.conversations (user_id, created_at DESC);

CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. CONVERSATION MESSAGES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.conversation_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  speaker TEXT NOT NULL CHECK (speaker IN ('person_a', 'person_b')),
  original_text TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  source_language TEXT NOT NULL,
  target_language TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_conversation_messages_conv_created
  ON public.conversation_messages (conversation_id, created_at ASC);

-- ============================================================================
-- 6. TRANSLATION USAGE (Shared Daily Quota Budget)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.translation_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usage_date DATE NOT NULL UNIQUE DEFAULT CURRENT_DATE,
  character_count INTEGER NOT NULL DEFAULT 0 CHECK (character_count >= 0),
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_translation_usage_date
  ON public.translation_usage (usage_date);

-- ============================================================================
-- AUTOMATIC PROFILE & PREFERENCES ON SIGNUP
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- ATOMIC QUOTA CONSUMPTION RPC (Service Role Only)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.consume_translation_quota(
  p_chars INTEGER,
  p_daily_limit INTEGER DEFAULT 5000
)
RETURNS TABLE (
  allowed BOOLEAN,
  used_characters INTEGER,
  remaining_characters INTEGER,
  daily_limit INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.translation_usage%ROWTYPE;
BEGIN
  IF p_chars IS NULL OR p_chars <= 0 THEN
    RETURN QUERY SELECT false, 0, 0, p_daily_limit;
    RETURN;
  END IF;

  INSERT INTO public.translation_usage (usage_date, character_count, request_count, updated_at)
  VALUES (CURRENT_DATE, 0, 0, now())
  ON CONFLICT (usage_date) DO NOTHING;

  SELECT * INTO v_row
  FROM public.translation_usage
  WHERE usage_date = CURRENT_DATE
  FOR UPDATE;

  IF (v_row.character_count + p_chars) > p_daily_limit THEN
    RETURN QUERY SELECT
      false,
      v_row.character_count,
      GREATEST(p_daily_limit - v_row.character_count, 0),
      p_daily_limit;
    RETURN;
  END IF;

  UPDATE public.translation_usage
  SET
    character_count = character_count + p_chars,
    request_count = request_count + 1,
    updated_at = now()
  WHERE id = v_row.id
  RETURNING * INTO v_row;

  RETURN QUERY SELECT
    true,
    v_row.character_count,
    GREATEST(p_daily_limit - v_row.character_count, 0),
    p_daily_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_translation_quota(INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.consume_translation_quota(INTEGER, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.consume_translation_quota(INTEGER, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.consume_translation_quota(INTEGER, INTEGER) TO service_role;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.translation_usage ENABLE ROW LEVEL SECURITY;

-- Profiles: users can view and update only their own profile
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Translations: users can manage only their own translations
CREATE POLICY "Users can view own translations"
  ON public.translations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own translations"
  ON public.translations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own translations"
  ON public.translations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own translations"
  ON public.translations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- User Preferences: users can view, insert, and update only their own preferences
CREATE POLICY "Users can view own preferences"
  ON public.user_preferences FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own preferences"
  ON public.user_preferences FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences"
  ON public.user_preferences FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Conversations: users can manage only their own conversations
CREATE POLICY "Users can view own conversations"
  ON public.conversations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own conversations"
  ON public.conversations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations"
  ON public.conversations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own conversations"
  ON public.conversations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Conversation Messages: accessible only to the parent conversation owner
CREATE POLICY "Users can view own conversation messages"
  ON public.conversation_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own conversation messages"
  ON public.conversation_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own conversation messages"
  ON public.conversation_messages FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

-- Translation Usage: no direct user read/write policies; managed strictly by service_role
-- (RLS enabled with no policies for anon/authenticated denies all direct client access)

-- ============================================================================
-- TABLE PRIVILEGES FOR AUTHENTICATED USERS
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.translations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.user_preferences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.conversations TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.conversation_messages TO authenticated;

REVOKE ALL ON public.translation_usage FROM anon, authenticated;
GRANT ALL ON public.translation_usage TO service_role;
