-- Insert existing authenticated users into profiles table
INSERT INTO public.profiles (id, first_name, last_name, email)
SELECT 
    id,
    raw_user_meta_data->>'first_name' as first_name,
    raw_user_meta_data->>'last_name' as last_name,
    email
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles)
ON CONFLICT (id) DO NOTHING; 