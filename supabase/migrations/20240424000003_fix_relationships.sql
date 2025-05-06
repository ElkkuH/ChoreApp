-- Drop existing foreign key constraints if they exist
ALTER TABLE IF EXISTS public.chorespaces_users
    DROP CONSTRAINT IF EXISTS chorespaces_users_user_id_fkey;

-- Add foreign key constraint to link chorespaces_users to profiles
ALTER TABLE public.chorespaces_users
    ADD CONSTRAINT chorespaces_users_user_id_fkey
    FOREIGN KEY (user_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

-- Update the RLS policy to use the correct relationship
DROP POLICY IF EXISTS "Users can view profiles of users in their chorespace" ON public.profiles;

CREATE POLICY "Users can view profiles of users in their chorespace"
    ON public.profiles
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespaces_users
            WHERE chorespaces_users.user_id = auth.uid()
            AND chorespaces_users.chorespace_id IN (
                SELECT chorespace_id FROM public.chorespaces_users
                WHERE user_id = profiles.id
            )
        )
    ); 