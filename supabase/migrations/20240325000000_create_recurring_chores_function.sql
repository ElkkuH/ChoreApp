-- Function to create new chores from recurring templates
CREATE OR REPLACE FUNCTION create_recurring_chores()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    recurring_chore RECORD;
    existing_chore RECORD;
    next_due_date DATE;
    current_dow INTEGER;
    is_sunday_night BOOLEAN;
BEGIN
    -- Get current day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
    current_dow := EXTRACT(DOW FROM CURRENT_DATE);
    -- Check if it's Sunday night (when the job runs at midnight)
    is_sunday_night := current_dow = 0;

    -- Get all recurring chores
    FOR recurring_chore IN 
        SELECT * FROM recurring_chores
    LOOP
        -- Check if a pending chore already exists for this recurring chore
        SELECT * INTO existing_chore
        FROM chores
        WHERE recurring_chore_id = recurring_chore.id
        AND status = 'pending'
        LIMIT 1;

        -- If no pending chore exists, reset the most recent completed one to pending or insert new
        IF existing_chore IS NULL THEN
            -- Calculate next due date based on recurrence pattern
            next_due_date := CASE recurring_chore.recurrence_pattern
                WHEN 'daily' THEN CURRENT_DATE  -- Due date is today for daily chores
                WHEN 'weekly' THEN 
                    -- Only create weekly chores on Sunday night
                    CASE 
                        WHEN is_sunday_night THEN
                            -- Calculate the next occurrence of the specified day
                            -- If the target day is before or equal to current day, add 7 days
                            -- This ensures the due date is always in the future
                            CASE 
                                WHEN recurring_chore.day_of_week <= current_dow THEN
                                    CURRENT_DATE + (7 + recurring_chore.day_of_week - current_dow) * INTERVAL '1 day'
                                ELSE
                                    CURRENT_DATE + (recurring_chore.day_of_week - current_dow) * INTERVAL '1 day'
                            END
                        ELSE
                            NULL  -- Don't create a chore if it's not Sunday night
                    END
                WHEN 'monthly' THEN
                    CASE 
                        WHEN recurring_chore.day_of_month > EXTRACT(DAY FROM CURRENT_DATE) THEN
                            (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month' + 
                             (recurring_chore.day_of_month - 1) * INTERVAL '1 day')::date
                        ELSE
                            (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '2 months' + 
                             (recurring_chore.day_of_month - 1) * INTERVAL '1 day')::date
                    END
            END;

            -- Only proceed if we have a valid next_due_date
            IF next_due_date IS NOT NULL THEN
                -- First try to reset the latest completed instance to pending
                UPDATE chores
                SET status = 'pending', completed_at = NULL, due_date = next_due_date
                WHERE id = (
                    SELECT id FROM chores
                    WHERE recurring_chore_id = recurring_chore.id
                      AND status = 'completed'
                    ORDER BY completed_at DESC NULLS LAST
                    LIMIT 1
                );

                -- If no completed instance was updated, insert a new chore as fallback
                IF NOT FOUND THEN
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
                        recurring_chore.title,
                        recurring_chore.description,
                        'pending',
                        recurring_chore.assigned_to,
                        recurring_chore.chorespace_id,
                        recurring_chore.effort,
                        recurring_chore.category,
                        next_due_date,
                        true,
                        recurring_chore.id,
                        recurring_chore.recurrence_pattern,
                        recurring_chore.day_of_week,
                        recurring_chore.day_of_month
                    );
                END IF;
            END IF;
        END IF;
    END LOOP;
END;
$$; 