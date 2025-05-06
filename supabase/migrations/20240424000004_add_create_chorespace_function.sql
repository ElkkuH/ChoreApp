-- Function to generate a random invite code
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

-- Function to create a new chorespace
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