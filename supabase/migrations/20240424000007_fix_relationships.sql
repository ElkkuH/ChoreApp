-- Drop existing foreign key constraints
ALTER TABLE IF EXISTS public.chorespaces_users
    DROP CONSTRAINT IF EXISTS chorespaces_users_user_id_fkey;

-- Add foreign key constraint to link chorespaces_users to profiles
ALTER TABLE public.chorespaces_users
    ADD CONSTRAINT chorespaces_users_user_id_fkey
    FOREIGN KEY (user_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;

-- Update the HomeScreen query to use the correct relationship
CREATE OR REPLACE VIEW public.chorespace_members AS
SELECT 
    cu.chorespace_id,
    cu.user_id,
    p.email
FROM public.chorespaces_users cu
JOIN public.profiles p ON p.id = cu.user_id;

-- Grant access to the view
GRANT SELECT ON public.chorespace_members TO authenticated; 