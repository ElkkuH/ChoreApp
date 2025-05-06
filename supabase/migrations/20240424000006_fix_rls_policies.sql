-- Drop existing policies
DROP POLICY IF EXISTS "Users can view members of their chorespaces" ON public.chorespaces_users;
DROP POLICY IF EXISTS "Users can join chorespaces" ON public.chorespaces_users;
DROP POLICY IF EXISTS "Users can view chorespaces they are members of" ON public.chorespaces;
DROP POLICY IF EXISTS "Users can view any chorespace by invite code" ON public.chorespaces;

-- Create simplified policies for chorespaces
CREATE POLICY "Users can view any chorespace"
    ON public.chorespaces
    FOR SELECT
    USING (true);

-- Create simplified policies for chorespaces_users
CREATE POLICY "Users can view any chorespace membership"
    ON public.chorespaces_users
    FOR SELECT
    USING (true);

CREATE POLICY "Users can join any chorespace"
    ON public.chorespaces_users
    FOR INSERT
    WITH CHECK (true); 