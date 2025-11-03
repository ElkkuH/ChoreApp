-- Add timezone support to chorespaces
ALTER TABLE chorespaces ADD COLUMN timezone TEXT DEFAULT 'UTC';

-- Update existing chorespaces to use UTC (they can be updated later via app)
UPDATE chorespaces SET timezone = 'UTC' WHERE timezone IS NULL;

-- Create timezone-aware function for recurring chores
CREATE OR REPLACE FUNCTION create_recurring_chores()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    recurring_chore RECORD;
    last_completed_chore RECORD;
    chorespace_timezone TEXT;
    current_date_in_timezone DATE;
    current_dow INTEGER;
    is_sunday_night BOOLEAN;
    last_completed_date DATE;
    should_reset_chore BOOLEAN;
BEGIN
    -- Get all recurring chores with their chorespace timezone
    FOR recurring_chore IN 
        SELECT rc.*, c.timezone as chorespace_timezone
        FROM recurring_chores rc
        JOIN chorespaces c ON c.id = rc.chorespace_id
    LOOP
        chorespace_timezone := COALESCE(recurring_chore.chorespace_timezone, 'UTC');
        
        -- Get current date in the chorespace's timezone
        current_date_in_timezone := (NOW() AT TIME ZONE chorespace_timezone)::DATE;
        
        -- Get current day of week in the chorespace's timezone
        current_dow := EXTRACT(DOW FROM (NOW() AT TIME ZONE chorespace_timezone));
        is_sunday_night := current_dow = 0;

        -- Only reset completed chores at the appropriate time
        IF recurring_chore.completed = true THEN
            -- For daily chores: reset at midnight (when hour = 0 in chorespace timezone)
            IF recurring_chore.recurrence_pattern = 'daily' THEN
                IF EXTRACT(HOUR FROM (NOW() AT TIME ZONE chorespace_timezone)) = 0 THEN
                    UPDATE recurring_chores
                    SET completed = false
                    WHERE id = recurring_chore.id;
                END IF;
            
            -- For weekly chores: reset on Sunday night at midnight
            ELSIF recurring_chore.recurrence_pattern = 'weekly' THEN
                IF is_sunday_night AND EXTRACT(HOUR FROM (NOW() AT TIME ZONE chorespace_timezone)) = 0 THEN
                    UPDATE recurring_chores
                    SET completed = false
                    WHERE id = recurring_chore.id;
                END IF;
            
            -- For monthly chores: reset on the 1st of the month at midnight
            ELSIF recurring_chore.recurrence_pattern = 'monthly' THEN
                IF EXTRACT(DAY FROM (NOW() AT TIME ZONE chorespace_timezone)) = 1 
                   AND EXTRACT(HOUR FROM (NOW() AT TIME ZONE chorespace_timezone)) = 0 THEN
                    UPDATE recurring_chores
                    SET completed = false
                    WHERE id = recurring_chore.id;
                END IF;
            END IF;
        END IF;
    END LOOP;
END;
$$;
