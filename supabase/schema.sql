-- Create tables
CREATE TABLE chorespaces (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_by UUID REFERENCES auth.users(id),
    invite_code TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE chorespaces_users (
    chorespace_id UUID REFERENCES chorespaces(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    PRIMARY KEY (chorespace_id, user_id)
);

CREATE TABLE chores (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'completed')),
    assigned_to UUID REFERENCES auth.users(id),
    chorespace_id UUID REFERENCES chorespaces(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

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

CREATE POLICY "Users can create chorespaces"
    ON chorespaces FOR INSERT
    WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can view their chorespace memberships"
    ON chorespaces_users FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Users can join chorespaces"
    ON chorespaces_users FOR INSERT
    WITH CHECK (user_id = auth.uid());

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