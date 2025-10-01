-- Add completed flag to recurring_chores
ALTER TABLE recurring_chores
ADD COLUMN IF NOT EXISTS completed BOOLEAN NOT NULL DEFAULT false;

-- Optional: index for quick filtering
CREATE INDEX IF NOT EXISTS idx_recurring_chores_completed
  ON recurring_chores (completed);



