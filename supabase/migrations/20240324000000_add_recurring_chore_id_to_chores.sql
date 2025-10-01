-- Add recurring_chore_id column to chores table
ALTER TABLE chores 
ADD COLUMN IF NOT EXISTS recurring_chore_id UUID REFERENCES recurring_chores(id),
ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS recurrence_pattern TEXT CHECK (recurrence_pattern IN ('daily', 'weekly', 'monthly')),
ADD COLUMN IF NOT EXISTS day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6),
ADD COLUMN IF NOT EXISTS day_of_month INTEGER CHECK (day_of_month >= 1 AND day_of_month <= 31); 