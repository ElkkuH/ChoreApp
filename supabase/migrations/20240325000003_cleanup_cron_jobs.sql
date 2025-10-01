-- First, drop all existing jobs
DO $$
DECLARE
    job_record RECORD;
BEGIN
    -- Get all jobs and unschedule them
    FOR job_record IN 
        SELECT jobname FROM cron.job
    LOOP
        PERFORM cron.unschedule(job_record.jobname);
    END LOOP;
END $$;

-- Clean up any old job run details
TRUNCATE TABLE cron.job_run_details;

-- Create our recurring chores job
SELECT cron.schedule(
    'create-recurring-chores-daily',  -- job name
    '0 0 * * *',                     -- cron schedule (midnight every day)
    'SELECT run_create_recurring_chores()'  -- command to run
);

-- Verify the setup
SELECT * FROM cron.job; 