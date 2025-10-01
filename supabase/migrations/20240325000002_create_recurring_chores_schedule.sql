-- Enable pg_cron extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a function to run create_recurring_chores with error handling
CREATE OR REPLACE FUNCTION run_create_recurring_chores()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Log the start of the job
    RAISE LOG 'Starting create_recurring_chores job at %', CURRENT_TIMESTAMP;

    -- Run the function
    PERFORM create_recurring_chores();

    -- Log successful completion
    RAISE LOG 'Successfully completed create_recurring_chores job at %', CURRENT_TIMESTAMP;
EXCEPTION WHEN OTHERS THEN
    -- Log any errors
    RAISE LOG 'Error in create_recurring_chores at %: %', CURRENT_TIMESTAMP, SQLERRM;
    
    -- Re-raise the error
    RAISE;
END;
$$;

-- Schedule the job to run daily at midnight
SELECT cron.schedule(
    'create-recurring-chores-daily',  -- job name
    '0 0 * * *',                     -- cron schedule (midnight every day)
    'SELECT run_create_recurring_chores()'  -- command to run
); 