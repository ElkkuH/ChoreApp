-- Drop all existing objects
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;

-- Grant necessary permissions
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO anon;

-- Create chorespaces table first
CREATE TABLE public.chorespaces (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_by UUID REFERENCES auth.users(id),
    invite_code TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create profiles table with reference to chorespaces
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    chorespace_id UUID REFERENCES public.chorespaces(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Grant access to profiles table
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO anon;

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policy for selecting profiles
CREATE POLICY "Users can view their own profile"
    ON public.profiles
    FOR SELECT
    USING (auth.uid() = id);

-- Create policy for updating profiles
CREATE POLICY "Users can update their own profile"
    ON public.profiles
    FOR UPDATE
    USING (auth.uid() = id);

-- Create policy for inserting profiles
CREATE POLICY "Users can insert their own profile"
    ON public.profiles
    FOR INSERT
    WITH CHECK (auth.uid() = id);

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
    p.chorespace_id,
    p.id as user_id,
    p.email,
    p.first_name,
    p.last_name
FROM public.profiles p
WHERE p.chorespace_id IS NOT NULL;

-- Grant access to chorespace_members view
GRANT SELECT ON public.chorespace_members TO authenticated;
GRANT SELECT ON public.chorespace_members TO anon;

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, first_name, last_name, email)
    VALUES (
        NEW.id,
        NEW.raw_user_meta_data->>'first_name',
        NEW.raw_user_meta_data->>'last_name',
        NEW.email
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to handle profile updates
CREATE OR REPLACE FUNCTION public.handle_profile_update()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.profiles
    SET 
        first_name = NEW.raw_user_meta_data->>'first_name',
        last_name = NEW.raw_user_meta_data->>'last_name',
        email = NEW.email,
        updated_at = timezone('utc'::text, now())
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- Create trigger for profile updates
CREATE TRIGGER on_auth_user_updated
    AFTER UPDATE ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_profile_update();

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

    UPDATE public.profiles
    SET chorespace_id = new_chorespace_id
    WHERE id = auth.uid();

    RETURN new_chorespace_id;
END;
$$;

-- Create function to join chorespace
CREATE OR REPLACE FUNCTION public.join_chorespace(invite_code TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    target_chorespace_id UUID;
BEGIN
    -- Get the chorespace ID from the invite code
    SELECT id INTO target_chorespace_id
    FROM public.chorespaces
    WHERE invite_code = upper(invite_code);

    IF target_chorespace_id IS NULL THEN
        RAISE EXCEPTION 'Invalid invite code';
    END IF;

    -- Update the user's profile with the new chorespace
    UPDATE public.profiles
    SET chorespace_id = target_chorespace_id
    WHERE id = auth.uid();

    RETURN target_chorespace_id;
END;
$$; 