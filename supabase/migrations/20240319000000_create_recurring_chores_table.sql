-- Create recurring_chores table
CREATE TABLE IF NOT EXISTS recurring_chores (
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