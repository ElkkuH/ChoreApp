-- Drop existing trigger and function
DROP TRIGGER IF EXISTS create_first_recurring_chore_trigger ON recurring_chores;
DROP FUNCTION IF EXISTS create_first_recurring_chore();

-- Trigger function to create first chore for new recurring templates
CREATE OR REPLACE FUNCTION create_first_recurring_chore()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    next_due_date DATE;
    current_dow INTEGER;
BEGIN
    -- Get current day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
    current_dow := EXTRACT(DOW FROM CURRENT_DATE);

    -- Calculate next due date based on recurrence pattern
    next_due_date := CASE NEW.recurrence_pattern
        WHEN 'daily' THEN CURRENT_DATE  -- Due date is today for daily chores
        WHEN 'weekly' THEN 
            -- Calculate the next occurrence of the specified day
            -- If the target day is before or equal to current day, add 7 days
            -- This ensures the due date is always in the future
            CASE 
                WHEN NEW.day_of_week <= current_dow THEN
                    CURRENT_DATE + (7 + NEW.day_of_week - current_dow) * INTERVAL '1 day'
                ELSE
                    CURRENT_DATE + (NEW.day_of_week - current_dow) * INTERVAL '1 day'
            END
        WHEN 'monthly' THEN
            CASE 
                WHEN NEW.day_of_month > EXTRACT(DAY FROM CURRENT_DATE) THEN
                    (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' + 
                     (NEW.day_of_month - 1) * INTERVAL '1 day')::date
                ELSE
                    (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '2 months' + 
                     (NEW.day_of_month - 1) * INTERVAL '1 day')::date
            END
    END;

    -- Create first chore
    INSERT INTO chores (
        title,
        description,
        status,
        assigned_to,
        chorespace_id,
        effort,
        category,
        due_date,
        is_recurring,
        recurring_chore_id,
        recurrence_pattern,
        day_of_week,
        day_of_month
    ) VALUES (
        NEW.title,
        NEW.description,
        'pending',
        NEW.assigned_to,
        NEW.chorespace_id,
        NEW.effort,
        NEW.category,
        next_due_date,
        true,
        NEW.id,
        NEW.recurrence_pattern,
        NEW.day_of_week,
        NEW.day_of_month
    );

    RETURN NEW;
END;
$$;

-- Create trigger
CREATE TRIGGER create_first_recurring_chore_trigger
    AFTER INSERT ON recurring_chores
    FOR EACH ROW
    EXECUTE FUNCTION create_first_recurring_chore(); 