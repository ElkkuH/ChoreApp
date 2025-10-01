-- Create push tokens table
CREATE TABLE IF NOT EXISTS public.user_push_tokens (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    push_token TEXT NOT NULL,
    device_type TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, push_token)
);

-- Enable RLS
ALTER TABLE public.user_push_tokens ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own push tokens"
    ON public.user_push_tokens
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own push tokens"
    ON public.user_push_tokens
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own push tokens"
    ON public.user_push_tokens
    FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own push tokens"
    ON public.user_push_tokens
    FOR DELETE
    USING (auth.uid() = user_id);

-- Create function to send push notifications
CREATE OR REPLACE FUNCTION public.send_push_notification(
    user_id UUID,
    title TEXT,
    body TEXT,
    data JSONB DEFAULT '{}'::jsonb
) RETURNS void AS $$
DECLARE
    push_token TEXT;
BEGIN
    -- Get the user's push token
    SELECT pt.push_token INTO push_token
    FROM public.user_push_tokens pt
    WHERE pt.user_id = send_push_notification.user_id
    LIMIT 1;

    -- If we have a push token, send the notification
    IF push_token IS NOT NULL THEN
        -- Make HTTP request to Expo push notification service
        PERFORM
            net.http_post(
                url := 'https://exp.host/--/api/v2/push/send',
                headers := jsonb_build_object(
                    'Content-Type', 'application/json'
                ),
                body := jsonb_build_object(
                    'to', push_token,
                    'title', title,
                    'body', body,
                    'data', data,
                    'sound', 'default',
                    'priority', 'high'
                )
            );
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger function for notifications
CREATE OR REPLACE FUNCTION public.handle_new_notification()
RETURNS TRIGGER AS $$
BEGIN
    -- Send push notification when a new notification is created
    PERFORM public.send_push_notification(
        NEW.user_id,
        CASE 
            WHEN NEW.type = 'haunt' THEN '👻 You''ve been haunted!'
            ELSE 'New Notification'
        END,
        NEW.message,
        jsonb_build_object(
            'type', NEW.type,
            'notification_id', NEW.id
        )
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for notifications
CREATE TRIGGER on_notification_created
    AFTER INSERT ON public.notifications
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_notification(); 