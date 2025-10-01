-- Add missing columns to recurring_chores table
ALTER TABLE recurring_chores 
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS recurring_type TEXT CHECK (recurring_type IN ('daily', 'weekly', 'monthly')); 