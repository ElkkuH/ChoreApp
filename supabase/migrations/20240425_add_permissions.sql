-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO anon;

-- Grant access to profiles table
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO anon;

-- Enable RLS on profiles if not already enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policy for selecting profiles if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'profiles' 
        AND policyname = 'Users can view their own profile'
    ) THEN
        CREATE POLICY "Users can view their own profile"
            ON public.profiles
            FOR SELECT
            USING (auth.uid() = id);
    END IF;
END $$;

-- Create policy for updating profiles if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'profiles' 
        AND policyname = 'Users can update their own profile'
    ) THEN
        CREATE POLICY "Users can update their own profile"
            ON public.profiles
            FOR UPDATE
            USING (auth.uid() = id);
    END IF;
END $$;

-- Create policy for inserting profiles if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'profiles' 
        AND policyname = 'Users can insert their own profile'
    ) THEN
        CREATE POLICY "Users can insert their own profile"
            ON public.profiles
            FOR INSERT
            WITH CHECK (auth.uid() = id);
    END IF;
END $$;

-- Grant access to chorespace_members view
GRANT SELECT ON public.chorespace_members TO authenticated;
GRANT SELECT ON public.chorespace_members TO anon;

-- Update join_chorespace function to fix ambiguous column reference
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
    WHERE chorespaces.invite_code = upper(invite_code);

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