-- Create function to check recurring chore limits before insert
CREATE OR REPLACE FUNCTION check_recurring_chore_limit()
RETURNS TRIGGER AS $$
DECLARE
    current_count INTEGER;
    max_limit INTEGER;
    recurring_pattern_value TEXT;
BEGIN
    -- Get the recurring pattern
    recurring_pattern_value := NEW.recurrence_pattern;
    
    -- Get the limit from chorespaces table
    SELECT max_recurring_chores_per_type INTO max_limit
    FROM chorespaces
    WHERE id = NEW.chorespace_id;
    
    -- Default to 3 if no limit is set
    IF max_limit IS NULL THEN
        max_limit := 3;
    END IF;
    
    -- Count existing recurring chores of the same type
    SELECT COUNT(*) INTO current_count
    FROM recurring_chores
    WHERE chorespace_id = NEW.chorespace_id
    AND recurrence_pattern = recurring_pattern_value;
    
    -- Check if adding this chore would exceed the limit
    IF current_count >= max_limit THEN
        RAISE EXCEPTION 'Maximum number of % recurring chores (%) has been reached for this chorespace', 
            recurring_pattern_value, max_limit;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce the limit
DROP TRIGGER IF EXISTS recurring_chore_limit_trigger ON recurring_chores;
CREATE TRIGGER recurring_chore_limit_trigger
    BEFORE INSERT ON recurring_chores
    FOR EACH ROW
    EXECUTE FUNCTION check_recurring_chore_limit();
