-- Add an 'effort' column to the chores table
ALTER TABLE public.chores
ADD COLUMN effort INTEGER NOT NULL DEFAULT 1; 