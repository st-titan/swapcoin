-- System configuration table
CREATE TABLE system_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key VARCHAR(100) UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_by UUID REFERENCES users(id)
);

-- Insert default configurations
INSERT INTO system_config (key, value, description) VALUES
('mixing', '{"enabled": true, "min_anonymity_set": 5, "max_anonymity_set": 100}'::jsonb, 'Mixing service configuration'),
('fees', '{"standard_rate": 0.005, "enhanced_rate": 0.006, "maximum_rate": 0.015}'::jsonb, 'Fee rates configuration'),
('limits', '{"min_amount_usd": 10, "max_amount_usd": 100000}'::jsonb, 'Transaction limits'),
('maintenance', '{"enabled": false, "message": "System under maintenance"}'::jsonb, 'Maintenance mode configuration');

-- Create index
CREATE INDEX idx_system_config_key ON system_config(key);

-- Function to update timestamp
CREATE OR REPLACE FUNCTION update_config_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_config_timestamp
    BEFORE UPDATE ON system_config
    FOR EACH ROW
    EXECUTE FUNCTION update_config_timestamp();

-- Create admin user role
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user';
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- Update existing users to have role
UPDATE users SET role = 'admin', is_admin = true WHERE id IN (
    SELECT id FROM users LIMIT 1
);
