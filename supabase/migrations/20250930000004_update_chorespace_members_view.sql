-- Update chorespace_members view to include avatar_icon
-- Drop the view and all dependent policies
DROP VIEW IF EXISTS public.chorespace_members CASCADE;

-- Recreate the view with avatar_icon
CREATE VIEW public.chorespace_members AS
SELECT 
    p.chorespace_id,
    p.id as user_id,
    p.email,
    p.first_name,
    p.last_name,
    p.avatar_icon
FROM public.profiles p
WHERE p.chorespace_id IS NOT NULL;

-- Grant access to chorespace_members view
GRANT SELECT ON public.chorespace_members TO authenticated;
GRANT SELECT ON public.chorespace_members TO anon;

-- Recreate the RLS policies that depend on chorespace_members
-- Chores policies
CREATE POLICY "Users can view chores in their chorespaces"
    ON public.chores
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.chorespace_id = chores.chorespace_id
            AND chorespace_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create chores in their chorespaces"
    ON public.chores
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.chorespace_id = chores.chorespace_id
            AND chorespace_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete chores in their chorespaces"
    ON public.chores
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.chorespace_id = chores.chorespace_id
            AND chorespace_members.user_id = auth.uid()
        )
    );

-- Recurring chores policies
CREATE POLICY "Users can view recurring chores in their chorespaces"
    ON public.recurring_chores
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.chorespace_id = recurring_chores.chorespace_id
            AND chorespace_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert recurring chores in their chorespaces"
    ON public.recurring_chores
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.chorespace_id = recurring_chores.chorespace_id
            AND chorespace_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update recurring chores in their chorespaces"
    ON public.recurring_chores
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.chorespace_id = recurring_chores.chorespace_id
            AND chorespace_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete recurring chores in their chorespaces"
    ON public.recurring_chores
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.chorespace_id = recurring_chores.chorespace_id
            AND chorespace_members.user_id = auth.uid()
        )
    );

-- Chorespaces policies
CREATE POLICY "Users can view their chorespaces"
    ON public.chorespaces
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespace_members
            WHERE chorespace_members.chorespace_id = chorespaces.id
            AND chorespace_members.user_id = auth.uid()
        )
    );
