-- Add max_recurring_chores_per_type column to chorespaces table
ALTER TABLE chorespaces ADD COLUMN IF NOT EXISTS max_recurring_chores_per_type INTEGER DEFAULT 3;

-- Add comment for clarity
COMMENT ON COLUMN chorespaces.max_recurring_chores_per_type IS 'Maximum number of recurring chores allowed per type (daily/weekly/monthly)';

-- Update existing chorespaces to have the default value
UPDATE chorespaces SET max_recurring_chores_per_type = 3 WHERE max_recurring_chores_per_type IS NULL;


