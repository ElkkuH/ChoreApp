-- Add name fields to auth.users table
ALTER TABLE auth.users 
ADD COLUMN IF NOT EXISTS first_name character varying(255),
ADD COLUMN IF NOT EXISTS last_name character varying(255);

-- Drop the existing view first
DROP VIEW IF EXISTS public.chorespace_members;

-- Recreate the view with the new fields from raw_user_meta_data
CREATE VIEW public.chorespace_members AS
SELECT 
    cu.chorespace_id,
    cu.user_id,
    u.email,
    u.raw_user_meta_data->>'first_name' as first_name,
    u.raw_user_meta_data->>'last_name' as last_name
FROM public.chorespaces_users cu
JOIN auth.users u ON u.id = cu.user_id; 