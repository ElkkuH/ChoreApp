-- Test the recurring chores job with week change simulation
DO $$
DECLARE
    job_id BIGINT;
    chore_count_before INTEGER;
    chore_count_after INTEGER;
    r RECORD;
    last_id UUID;
    test_date DATE;
    test_chorespace_id UUID;
    test_user_id UUID;
BEGIN
    RAISE NOTICE E'\n\n==========================================';
    RAISE NOTICE 'STARTING RECURRING CHORES TEST';
    RAISE NOTICE '==========================================\n';

    -- Create test data
    RAISE NOTICE 'Setting up test data...';
    
    -- First, get or create a test chorespace
    SELECT id INTO test_chorespace_id FROM chorespaces LIMIT 1;
    IF test_chorespace_id IS NULL THEN
        INSERT INTO chorespaces (name, created_by) 
        VALUES ('Test Chorespace', '00000000-0000-0000-0000-000000000000')
        RETURNING id INTO test_chorespace_id;
    END IF;

    -- Get or create a test user
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    IF test_user_id IS NULL THEN
        test_user_id := '00000000-0000-0000-0000-000000000000';
    END IF;

    -- Create some test recurring chores
    RAISE NOTICE 'Creating test recurring chores...';
    INSERT INTO recurring_chores (
        title,
        description,
        chorespace_id,
        assigned_to,
        effort,
        category,
        recurrence_pattern,
        day_of_week
    ) VALUES 
    ('Weekly Test Chore 1', 'Test weekly chore 1', test_chorespace_id, test_user_id, 1, 'general', 'weekly', 1),  -- Monday
    ('Weekly Test Chore 2', 'Test weekly chore 2', test_chorespace_id, test_user_id, 2, 'general', 'weekly', 3),  -- Wednesday
    ('Daily Test Chore', 'Test daily chore', test_chorespace_id, test_user_id, 1, 'general', 'daily', NULL);

    -- Create some completed chores for these recurring templates
    RAISE NOTICE 'Creating completed chores for test templates...';
    INSERT INTO chores (
        title,
        description,
        status,
        assigned_to,
        chorespace_id,
        effort,
        category,
        completed_at,
        is_recurring,
        recurring_chore_id,
        recurrence_pattern,
        day_of_week
    )
    SELECT 
        title,
        description,
        'completed',
        assigned_to,
        chorespace_id,
        effort,
        category,
        CURRENT_TIMESTAMP,
        true,
        id,
        recurrence_pattern,
        day_of_week
    FROM recurring_chores;

    RAISE NOTICE E'\n==========================================';
    RAISE NOTICE 'TEST 1: SUNDAY (WEEK CHANGE)';
    RAISE NOTICE '==========================================\n';

    -- Set test date to a Sunday
    test_date := '2024-03-24';  -- This was a Sunday
    RAISE NOTICE 'Setting test date to Sunday: %', test_date;
    
    -- Count chores before running
    SELECT COUNT(*) INTO chore_count_before FROM chores;
    RAISE NOTICE 'Chores before test: %', chore_count_before;
    
    -- Get the last ID before running
    SELECT id INTO last_id FROM chores ORDER BY created_at DESC LIMIT 1;
    
    -- Run the job with simulated Sunday
    RAISE NOTICE 'Running job with Sunday date...';
    PERFORM set_config('app.current_date', test_date::text, false);
    PERFORM run_create_recurring_chores();
    PERFORM set_config('app.current_date', 'now', false);
    
    -- Count chores after running
    SELECT COUNT(*) INTO chore_count_after FROM chores;
    
    -- Log the results
    RAISE NOTICE E'\nResults for Sunday test:';
    RAISE NOTICE '------------------------------------------';
    RAISE NOTICE 'New chores created: %', chore_count_after - chore_count_before;
    
    -- Show any new chores created
    RAISE NOTICE E'\nNew chores created on Sunday:';
    RAISE NOTICE '------------------------------------------';
    FOR r IN 
        SELECT id, title, due_date, recurring_chore_id, day_of_week
        FROM chores 
        WHERE created_at > (SELECT created_at FROM chores WHERE id = last_id)
        ORDER BY created_at DESC
    LOOP
        RAISE NOTICE 'Chore: %', r.title;
        RAISE NOTICE '  - Due Date: %', r.due_date;
        RAISE NOTICE '  - Day of Week: %', r.day_of_week;
        RAISE NOTICE '  - Recurring ID: %', r.recurring_chore_id;
        RAISE NOTICE '------------------------------------------';
    END LOOP;

    RAISE NOTICE E'\n==========================================';
    RAISE NOTICE 'TEST 2: MONDAY (NON-WEEK CHANGE)';
    RAISE NOTICE '==========================================\n';

    -- Now test on a non-Sunday
    test_date := '2024-03-25';  -- This was a Monday
    RAISE NOTICE 'Setting test date to Monday: %', test_date;
    
    -- Get the last ID before running
    SELECT id INTO last_id FROM chores ORDER BY created_at DESC LIMIT 1;
    
    -- Run the job with simulated Monday
    RAISE NOTICE 'Running job with Monday date...';
    PERFORM set_config('app.current_date', test_date::text, false);
    PERFORM run_create_recurring_chores();
    PERFORM set_config('app.current_date', 'now', false);
    
    -- Count chores after running
    SELECT COUNT(*) INTO chore_count_after FROM chores;
    
    -- Log the results
    RAISE NOTICE E'\nResults for Monday test:';
    RAISE NOTICE '------------------------------------------';
    RAISE NOTICE 'New chores created: %', chore_count_after - chore_count_before;
    
    -- Show any new chores created
    RAISE NOTICE E'\nNew chores created on Monday:';
    RAISE NOTICE '------------------------------------------';
    FOR r IN 
        SELECT id, title, due_date, recurring_chore_id, day_of_week
        FROM chores 
        WHERE created_at > (SELECT created_at FROM chores WHERE id = last_id)
        ORDER BY created_at DESC
    LOOP
        RAISE NOTICE 'Chore: %', r.title;
        RAISE NOTICE '  - Due Date: %', r.due_date;
        RAISE NOTICE '  - Day of Week: %', r.day_of_week;
        RAISE NOTICE '  - Recurring ID: %', r.recurring_chore_id;
        RAISE NOTICE '------------------------------------------';
    END LOOP;

    -- Clean up test data
    RAISE NOTICE E'\n==========================================';
    RAISE NOTICE 'Cleaning up test data...';
    DELETE FROM chores WHERE recurring_chore_id IN (SELECT id FROM recurring_chores WHERE title LIKE 'Test%');
    DELETE FROM recurring_chores WHERE title LIKE 'Test%';
    RAISE NOTICE 'Test data cleaned up';
    RAISE NOTICE '==========================================\n';
END $$; 