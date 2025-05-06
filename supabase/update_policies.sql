-- Enable RLS
ALTER TABLE chorespaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE chorespaces_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE chores ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their chorespaces" ON chorespaces;
DROP POLICY IF EXISTS "Users can create chorespaces" ON chorespaces;
DROP POLICY IF EXISTS "Users can view their chorespace memberships" ON chorespaces_users;
DROP POLICY IF EXISTS "Users can join chorespaces" ON chorespaces_users;
DROP POLICY IF EXISTS "Users can view chores in their chorespaces" ON chores;
DROP POLICY IF EXISTS "Users can create chores in their chorespaces" ON chores;
DROP POLICY IF EXISTS "Users can update their assigned chores" ON chores;

-- Create new policies
CREATE POLICY "Users can view their chorespaces"
    ON chorespaces FOR SELECT
    USING (
        id IN (
            SELECT chorespace_id 
            FROM chorespaces_users 
            WHERE user_id = auth.uid()
        )
    );

-- Allow any authenticated user to create a chorespace
CREATE POLICY "Users can create chorespaces"
    ON chorespaces FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can view their chorespace memberships"
    ON chorespaces_users FOR SELECT
    USING (user_id = auth.uid());

-- Allow any authenticated user to join a chorespace
CREATE POLICY "Users can join chorespaces"
    ON chorespaces_users FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can view chores in their chorespaces"
    ON chores FOR SELECT
    USING (
        chorespace_id IN (
            SELECT chorespace_id 
            FROM chorespaces_users 
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create chores in their chorespaces"
    ON chores FOR INSERT
    WITH CHECK (
        chorespace_id IN (
            SELECT chorespace_id 
            FROM chorespaces_users 
            WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their assigned chores"
    ON chores FOR UPDATE
    USING (assigned_to = auth.uid())
    WITH CHECK (assigned_to = auth.uid());

-- Grant necessary permissions to authenticated users
GRANT ALL ON chorespaces TO authenticated;
GRANT ALL ON chorespaces_users TO authenticated;
GRANT ALL ON chores TO authenticated; 