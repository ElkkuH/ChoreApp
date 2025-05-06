-- Drop all existing tables, views, and functions
DROP VIEW IF EXISTS public.chorespace_members;
DROP TABLE IF EXISTS public.chores;
DROP TABLE IF EXISTS public.chorespaces_users;
DROP TABLE IF EXISTS public.chorespaces;
DROP FUNCTION IF EXISTS public.generate_invite_code();
DROP FUNCTION IF EXISTS public.create_chorespace();

-- Create chorespaces table
CREATE TABLE public.chorespaces (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_by UUID REFERENCES auth.users(id),
    invite_code TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create chorespaces_users table
CREATE TABLE public.chorespaces_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    chorespace_id UUID REFERENCES public.chorespaces(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(chorespace_id, user_id)
);

-- Create chores table
CREATE TABLE public.chores (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    assigned_to UUID REFERENCES auth.users(id),
    chorespace_id UUID REFERENCES public.chorespaces(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create chorespace_members view
CREATE VIEW public.chorespace_members AS
SELECT 
    cu.chorespace_id,
    cu.user_id,
    u.email,
    u.raw_user_meta_data->>'first_name' as first_name,
    u.raw_user_meta_data->>'last_name' as last_name
FROM public.chorespaces_users cu
JOIN auth.users u ON u.id = cu.user_id;

-- Create function to generate invite code
CREATE OR REPLACE FUNCTION public.generate_invite_code()
RETURNS TRIGGER AS $$
BEGIN
    NEW.invite_code := upper(substring(md5(random()::text), 1, 6));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for invite code generation
CREATE TRIGGER set_invite_code
    BEFORE INSERT ON public.chorespaces
    FOR EACH ROW
    EXECUTE FUNCTION public.generate_invite_code();

-- Create function to create chorespace
CREATE OR REPLACE FUNCTION public.create_chorespace()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_chorespace_id UUID;
BEGIN
    INSERT INTO public.chorespaces (created_by)
    VALUES (auth.uid())
    RETURNING id INTO new_chorespace_id;

    INSERT INTO public.chorespaces_users (chorespace_id, user_id)
    VALUES (new_chorespace_id, auth.uid());

    RETURN new_chorespace_id;
END;
$$; 