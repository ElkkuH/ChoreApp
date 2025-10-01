-- Add DELETE policy for chores table
CREATE POLICY "Users can delete chores in their chorespaces"
    ON chores FOR DELETE
    USING (
        chorespace_id IN (
            SELECT chorespace_id 
            FROM chorespaces_users 
            WHERE user_id = auth.uid()
        )
    ); 