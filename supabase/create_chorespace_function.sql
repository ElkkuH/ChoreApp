-- Create a function to create a chorespace and add the creator as a member
CREATE OR REPLACE FUNCTION create_chorespace()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_chorespace_id UUID;
    invite_code TEXT;
BEGIN
    -- Generate a random invite code
    invite_code := substr(md5(random()::text), 1, 8);
    
    -- Create the chorespace
    INSERT INTO chorespaces (created_by, invite_code)
    VALUES (auth.uid(), invite_code)
    RETURNING id INTO new_chorespace_id;
    
    -- Add the creator as a member
    INSERT INTO chorespaces_users (chorespace_id, user_id)
    VALUES (new_chorespace_id, auth.uid());
    
    RETURN new_chorespace_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION create_chorespace() TO authenticated; 