-- Grant permissions for chorespaces table
GRANT ALL ON chorespaces TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Grant permissions for recurring_chores table
GRANT ALL ON recurring_chores TO authenticated;

-- Grant permissions for chores table
GRANT ALL ON chores TO authenticated;

-- Enable RLS on tables (not views)
ALTER TABLE chorespaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_chores ENABLE ROW LEVEL SECURITY;
ALTER TABLE chores ENABLE ROW LEVEL SECURITY;

-- Create or replace policies for chorespaces
CREATE POLICY "Users can view their chorespaces"
ON chorespaces
FOR SELECT
USING (
  id IN (
    SELECT chorespace_id FROM chorespace_members
    WHERE user_id = auth.uid()
  )
);

-- Grant permissions for the chorespace_members view
GRANT SELECT ON chorespace_members TO authenticated; 