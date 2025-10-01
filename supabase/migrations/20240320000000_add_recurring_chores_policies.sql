-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view recurring chores in their chorespaces" ON recurring_chores;
DROP POLICY IF EXISTS "Users can insert recurring chores in their chorespaces" ON recurring_chores;
DROP POLICY IF EXISTS "Users can update recurring chores in their chorespaces" ON recurring_chores;
DROP POLICY IF EXISTS "Users can delete recurring chores in their chorespaces" ON recurring_chores;

-- Enable Row Level Security
ALTER TABLE recurring_chores ENABLE ROW LEVEL SECURITY;

-- Create policies for recurring_chores table
CREATE POLICY "Users can view recurring chores in their chorespaces"
ON recurring_chores
FOR SELECT
USING (
  chorespace_id IN (
    SELECT id FROM chorespaces
    WHERE id IN (
      SELECT chorespace_id FROM chorespace_members
      WHERE user_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can insert recurring chores in their chorespaces"
ON recurring_chores
FOR INSERT
WITH CHECK (
  chorespace_id IN (
    SELECT id FROM chorespaces
    WHERE id IN (
      SELECT chorespace_id FROM chorespace_members
      WHERE user_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can update recurring chores in their chorespaces"
ON recurring_chores
FOR UPDATE
USING (
  chorespace_id IN (
    SELECT id FROM chorespaces
    WHERE id IN (
      SELECT chorespace_id FROM chorespace_members
      WHERE user_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can delete recurring chores in their chorespaces"
ON recurring_chores
FOR DELETE
USING (
  chorespace_id IN (
    SELECT id FROM chorespaces
    WHERE id IN (
      SELECT chorespace_id FROM chorespace_members
      WHERE user_id = auth.uid()
    )
  )
); 