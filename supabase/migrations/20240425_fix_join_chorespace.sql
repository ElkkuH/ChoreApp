-- Drop the existing function
DROP FUNCTION IF EXISTS public.join_chorespace(TEXT);

-- Recreate the function with explicit table references
CREATE OR REPLACE FUNCTION public.join_chorespace(input_invite_code TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    target_chorespace_id UUID;
BEGIN
    -- Get the chorespace ID from the invite code
    SELECT c.id INTO target_chorespace_id
    FROM public.chorespaces c
    WHERE c.invite_code = upper(input_invite_code);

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