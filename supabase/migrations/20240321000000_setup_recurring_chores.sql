-- Drop existing table and policies if they exist
DROP TABLE IF EXISTS recurring_chores CASCADE;

-- Create recurring_chores table
CREATE TABLE recurring_chores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  assigned_to UUID REFERENCES auth.users(id),
  chorespace_id UUID REFERENCES chorespaces(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  effort INTEGER DEFAULT 1,
  category TEXT DEFAULT 'general',
  recurrence_pattern TEXT NOT NULL CHECK (recurrence_pattern IN ('daily', 'weekly', 'monthly')),
  day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6),
  day_of_month INTEGER CHECK (day_of_month >= 1 AND day_of_month <= 31),
  CONSTRAINT valid_weekly_chore CHECK (
    (recurrence_pattern = 'weekly' AND day_of_week IS NOT NULL) OR
    (recurrence_pattern != 'weekly')
  ),
  CONSTRAINT valid_monthly_chore CHECK (
    (recurrence_pattern = 'monthly' AND day_of_month IS NOT NULL) OR
    (recurrence_pattern != 'monthly')
  )
);

-- Enable Row Level Security
ALTER TABLE recurring_chores ENABLE ROW LEVEL SECURITY;

-- Create policies for recurring_chores table
CREATE POLICY "Users can view recurring chores in their chorespaces"
ON recurring_chores
FOR SELECT
USING (
  chorespace_id IN (
    SELECT id FROM chorespaces
    WHERE id IN (
      SELECT chorespace_id FROM chorespace_members
      WHERE user_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can insert recurring chores in their chorespaces"
ON recurring_chores
FOR INSERT
WITH CHECK (
  chorespace_id IN (
    SELECT id FROM chorespaces
    WHERE id IN (
      SELECT chorespace_id FROM chorespace_members
      WHERE user_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can update recurring chores in their chorespaces"
ON recurring_chores
FOR UPDATE
USING (
  chorespace_id IN (
    SELECT id FROM chorespaces
    WHERE id IN (
      SELECT chorespace_id FROM chorespace_members
      WHERE user_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can delete recurring chores in their chorespaces"
ON recurring_chores
FOR DELETE
USING (
  chorespace_id IN (
    SELECT id FROM chorespaces
    WHERE id IN (
      SELECT chorespace_id FROM chorespace_members
      WHERE user_id = auth.uid()
    )
  )
);

-- Grant necessary permissions to authenticated users
GRANT ALL ON recurring_chores TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated; 