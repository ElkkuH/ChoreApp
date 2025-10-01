-- Add avatar_icon to profiles
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS avatar_icon TEXT;

-- Optional default
UPDATE profiles SET avatar_icon = 'person-circle' WHERE avatar_icon IS NULL;

-- Optional: policy remains the same; profiles RLS should already allow user to update their own row


