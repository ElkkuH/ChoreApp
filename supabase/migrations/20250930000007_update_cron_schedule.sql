-- Update cron job to run every hour instead of daily for better timezone handling
-- First unschedule the existing job
SELECT cron.unschedule('create-recurring-chores-daily');

-- Schedule new hourly job
SELECT cron.schedule(
    'create-recurring-chores-hourly',  -- job name
    '0 * * * *',                      -- cron schedule (every hour at minute 0)
    'SELECT run_create_recurring_chores()'  -- command to run
);

-- Verify the new job is scheduled
SELECT * FROM cron.job WHERE jobname = 'create-recurring-chores-hourly';


