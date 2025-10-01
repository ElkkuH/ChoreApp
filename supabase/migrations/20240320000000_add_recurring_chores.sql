-- Add recurring chore fields to chores table
ALTER TABLE chores
ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS recurrence_pattern TEXT,
ADD COLUMN IF NOT EXISTS day_of_week INTEGER,
ADD COLUMN IF NOT EXISTS day_of_month INTEGER;

-- Create index for recurring chores
CREATE INDEX IF NOT EXISTS idx_chores_recurring ON chores(is_recurring); 