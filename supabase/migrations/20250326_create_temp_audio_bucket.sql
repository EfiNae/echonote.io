
-- Create temp_audio bucket if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM storage.buckets WHERE id = 'temp_audio'
    ) THEN
        INSERT INTO storage.buckets
            (id, name, public)
        VALUES
            ('temp_audio', 'temp_audio', true);
        
        -- Create policy to allow authenticated users to upload files
        INSERT INTO storage.policies (name, bucket_id, operation, expression)
        VALUES 
            ('Allow authenticated users to upload', 'temp_audio', 'INSERT', '(auth.role() = ''authenticated'')'),
            ('Allow authenticated users to update', 'temp_audio', 'UPDATE', '(auth.role() = ''authenticated'')'),
            ('Allow authenticated users to delete', 'temp_audio', 'DELETE', '(auth.role() = ''authenticated'')'),
            ('Allow authenticated users to select', 'temp_audio', 'SELECT', '(auth.role() = ''authenticated'')'),
            ('Allow public users to select', 'temp_audio', 'SELECT', 'true');
    END IF;
END $$;
