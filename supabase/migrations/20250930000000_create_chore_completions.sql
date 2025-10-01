-- Create table to store historical completions for recurring chores
CREATE TABLE IF NOT EXISTS chore_completions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  chore_id UUID REFERENCES chores(id) ON DELETE SET NULL,
  recurring_chore_id UUID REFERENCES recurring_chores(id) ON DELETE SET NULL,
  chorespace_id UUID REFERENCES chorespaces(id) ON DELETE CASCADE,
  completed_by UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,
  effort INTEGER,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Basic RLS (adjust as needed for your app policies)
ALTER TABLE chore_completions ENABLE ROW LEVEL SECURITY;

-- Allow users in the same chorespace to read completions
DROP POLICY IF EXISTS "Users can view their chorespace completions" ON chore_completions;
CREATE POLICY "Users can view their chorespace completions"
  ON chore_completions FOR SELECT
  USING (
    chorespace_id IN (
      SELECT chorespace_id FROM chorespaces_users WHERE user_id = auth.uid()
    )
  );

-- Allow inserts for authenticated users in their chorespaces
DROP POLICY IF EXISTS "Users can insert completions in their chorespaces" ON chore_completions;
CREATE POLICY "Users can insert completions in their chorespaces"
  ON chore_completions FOR INSERT
  WITH CHECK (
    chorespace_id IN (
      SELECT chorespace_id FROM chorespaces_users WHERE user_id = auth.uid()
    )
  );

GRANT SELECT, INSERT ON chore_completions TO authenticated;



