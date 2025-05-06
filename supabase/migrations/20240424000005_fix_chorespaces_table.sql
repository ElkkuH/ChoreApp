-- Drop existing tables if they exist
DROP TABLE IF EXISTS public.chorespaces_users CASCADE;
DROP TABLE IF EXISTS public.chorespaces CASCADE;

-- Create chorespaces table
CREATE TABLE public.chorespaces (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    invite_code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create chorespaces_users table
CREATE TABLE public.chorespaces_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    chorespace_id UUID NOT NULL REFERENCES public.chorespaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    UNIQUE(chorespace_id, user_id)
);

-- Enable Row Level Security
ALTER TABLE public.chorespaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chorespaces_users ENABLE ROW LEVEL SECURITY;

-- Create policies for chorespaces
CREATE POLICY "Users can view chorespaces they are members of"
    ON public.chorespaces
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespaces_users
            WHERE chorespaces_users.chorespace_id = chorespaces.id
            AND chorespaces_users.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can view any chorespace by invite code"
    ON public.chorespaces
    FOR SELECT
    USING (true);

-- Create policies for chorespaces_users
CREATE POLICY "Users can view members of their chorespaces"
    ON public.chorespaces_users
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.chorespaces_users
            WHERE chorespaces_users.chorespace_id = chorespaces_users.chorespace_id
            AND chorespaces_users.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can join chorespaces"
    ON public.chorespaces_users
    FOR INSERT
    WITH CHECK (true);

-- Create function to generate a random invite code
CREATE OR REPLACE FUNCTION generate_invite_code()
RETURNS TEXT AS $$
DECLARE
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    result TEXT := '';
    i INTEGER := 0;
BEGIN
    FOR i IN 1..6 LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Create function to create a new chorespace
CREATE OR REPLACE FUNCTION create_chorespace()
RETURNS UUID AS $$
DECLARE
    new_chorespace_id UUID;
    new_invite_code TEXT;
BEGIN
    -- Generate a unique invite code
    LOOP
        new_invite_code := generate_invite_code();
        EXIT WHEN NOT EXISTS (
            SELECT 1 FROM chorespaces 
            WHERE invite_code = new_invite_code
        );
    END LOOP;

    -- Create the chorespace
    INSERT INTO chorespaces (invite_code)
    VALUES (new_invite_code)
    RETURNING id INTO new_chorespace_id;

    -- Add the current user to the chorespace
    INSERT INTO chorespaces_users (chorespace_id, user_id)
    VALUES (new_chorespace_id, auth.uid());

    RETURN new_chorespace_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 