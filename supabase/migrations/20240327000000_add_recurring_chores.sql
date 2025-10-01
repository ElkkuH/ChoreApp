-- Create enum for recurring types
CREATE TYPE recurring_type AS ENUM ('daily', 'weekly', 'monthly');

-- Create recurring chores table
CREATE TABLE IF NOT EXISTS public.recurring_chores (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    chorespace_id UUID REFERENCES public.chorespaces(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    effort INTEGER DEFAULT 1,
    assigned_to UUID REFERENCES auth.users(id),
    recurring_type recurring_type NOT NULL,
    day_of_week INTEGER, -- 0-6 for weekly chores (0 = Sunday)
    day_of_month INTEGER, -- 1-31 for monthly chores
    time_of_day TIME NOT NULL DEFAULT '09:00:00',
    last_created_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.recurring_chores ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view recurring chores in their chorespaces"
    ON public.recurring_chores
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.user_id = auth.uid()
            AND chorespace_members.chorespace_id = recurring_chores.chorespace_id
        )
    );

CREATE POLICY "Users can insert recurring chores in their chorespaces"
    ON public.recurring_chores
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.user_id = auth.uid()
            AND chorespace_members.chorespace_id = recurring_chores.chorespace_id
        )
    );

CREATE POLICY "Users can update recurring chores in their chorespaces"
    ON public.recurring_chores
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.user_id = auth.uid()
            AND chorespace_members.chorespace_id = recurring_chores.chorespace_id
        )
    );

CREATE POLICY "Users can delete recurring chores in their chorespaces"
    ON public.recurring_chores
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.user_id = auth.uid()
            AND chorespace_members.chorespace_id = recurring_chores.chorespace_id
        )
    );

-- Enable the pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a function to handle recurring chores
CREATE OR REPLACE FUNCTION handle_recurring_chores()
RETURNS void AS $$
BEGIN
    -- Create new chores for recurring chores that are due
    INSERT INTO chores (
        title,
        description,
        due_date,
        status,
        assigned_to,
        created_by,
        chorespace_id,
        effort_level,
        is_recurring,
        recurrence_pattern,
        parent_chore_id
    )
    SELECT 
        title,
        description,
        CASE 
            WHEN recurrence_pattern = 'daily' THEN due_date + INTERVAL '1 day'
            WHEN recurrence_pattern = 'weekly' THEN due_date + INTERVAL '7 days'
            WHEN recurrence_pattern = 'monthly' THEN due_date + INTERVAL '1 month'
        END as new_due_date,
        'pending',
        assigned_to,
        created_by,
        chorespace_id,
        effort_level,
        true,
        recurrence_pattern,
        id
    FROM chores
    WHERE is_recurring = true
    AND status = 'completed'
    AND due_date <= CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;

-- Create a cron job to run the function daily at midnight
SELECT cron.schedule(
    'handle-recurring-chores',
    '0 0 * * *',
    'SELECT handle_recurring_chores()'
); 