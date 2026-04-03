-- Loyalty Program Migration

-- Create loyalty tiers
CREATE TYPE loyalty_tier AS ENUM (
    'NONE',      -- No tier yet
    'MEMBER',    -- 0-1000 points
    'SILVER',    -- 1000-5000 points
    'GOLD',      -- 5000-20000 points
    'PLATINUM',  -- 20000-50000 points
    'DIAMOND'    -- 50000+ points
);

-- Create user loyalty accounts
CREATE TABLE loyalty_accounts (
    user_id UUID PRIMARY KEY REFERENCES users(id),
    
    -- Points
    total_points DECIMAL(20, 8) DEFAULT 0,
    available_points DECIMAL(20, 8) DEFAULT 0,
    redeemed_points DECIMAL(20, 8) DEFAULT 0,
    
    -- Tier
    current_tier loyalty_tier DEFAULT 'NONE',
    
    -- Stats
    lifetime_swaps INTEGER DEFAULT 0,
    lifetime_volume_usd DECIMAL(20, 8) DEFAULT 0,
    
    -- Tier benefits tracking
    tier_discount_used_this_month DECIMAL(5, 4) DEFAULT 0,
    tier_discount_reset_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create points transactions table
CREATE TABLE loyalty_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    
    -- Transaction details
    transaction_type VARCHAR(50) NOT NULL, -- EARN, REDEEM, BONUS, ADJUSTMENT
    points DECIMAL(20, 8) NOT NULL,
    points_usd_value DECIMAL(20, 8),
    
    -- Reference
    order_id UUID REFERENCES orders(id),
    description TEXT,
    
    -- Metadata
    metadata JSONB,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create cashback transactions table
CREATE TABLE cashback_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    order_id UUID NOT NULL REFERENCES orders(id),
    
    -- Cashback details
    order_amount_usd DECIMAL(20, 8) NOT NULL,
    cashback_rate DECIMAL(5, 4) NOT NULL,
    cashback_amount_usd DECIMAL(20, 8) NOT NULL,
    cashback_points DECIMAL(20, 8) NOT NULL,
    
    -- Status
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, CONFIRMED, PAID
    paid_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create reward catalog table
CREATE TABLE loyalty_rewards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Reward details
    name VARCHAR(100) NOT NULL,
    description TEXT,
    reward_type VARCHAR(50) NOT NULL, -- FEE_DISCOUNT, CASHBACK_BOOST, MERCHANDISE, SERVICE
    
    -- Cost
    points_cost DECIMAL(20, 8),
    tier_required loyalty_tier,
    
    -- Value
    discount_percent DECIMAL(5, 4),
    boost_multiplier DECIMAL(3, 2),
    
    -- Availability
    is_active BOOLEAN DEFAULT true,
    stock_remaining INTEGER,
    total_redeemed INTEGER DEFAULT 0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create reward redemptions table
CREATE TABLE loyalty_redemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    reward_id UUID NOT NULL REFERENCES loyalty_rewards(id),
    
    -- Redemption details
    points_spent DECIMAL(20, 8) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, USED, EXPIRED
    
    -- Usage tracking
    used_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_loyalty_txs_user ON loyalty_transactions(user_id);
CREATE INDEX idx_loyalty_txs_type ON loyalty_transactions(transaction_type);
CREATE INDEX idx_cashback_user ON cashback_transactions(user_id);
CREATE INDEX idx_cashback_status ON cashback_transactions(status);
CREATE INDEX idx_redemptions_user ON loyalty_redemptions(user_id);

-- Create function to get tier from points
CREATE OR REPLACE FUNCTION get_tier_from_points(points DECIMAL(20, 8))
RETURNS loyalty_tier AS $$
BEGIN
    RETURN CASE
        WHEN points >= 50000 THEN 'DIAMOND'
        WHEN points >= 20000 THEN 'PLATINUM'
        WHEN points >= 5000 THEN 'GOLD'
        WHEN points >= 1000 THEN 'SILVER'
        WHEN points > 0 THEN 'MEMBER'
        ELSE 'NONE'
    END;
END;
$$ LANGUAGE plpgsql;

-- Create function to get cashback rate for tier
CREATE OR REPLACE FUNCTION get_cashback_rate(tier loyalty_tier)
RETURNS DECIMAL AS $$
BEGIN
    RETURN CASE tier
        WHEN 'NONE' THEN 0
        WHEN 'MEMBER' THEN 0.0005    -- 0.05%
        WHEN 'SILVER' THEN 0.0010    -- 0.10%
        WHEN 'GOLD' THEN 0.0020      -- 0.20%
        WHEN 'PLATINUM' THEN 0.0030  -- 0.30%
        WHEN 'DIAMOND' THEN 0.0050   -- 0.50%
    END;
END;
$$ LANGUAGE plpgsql;

-- Create function to get fee discount for tier
CREATE OR REPLACE FUNCTION get_fee_discount(tier loyalty_tier)
RETURNS DECIMAL AS $$
BEGIN
    RETURN CASE tier
        WHEN 'NONE' THEN 0
        WHEN 'MEMBER' THEN 0.0000    -- 0%
        WHEN 'SILVER' THEN 0.0005    -- 0.05%
        WHEN 'GOLD' THEN 0.0010      -- 0.10%
        WHEN 'PLATINUM' THEN 0.0015  -- 0.15%
        WHEN 'DIAMOND' THEN 0.0025   -- 0.25%
    END;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update loyalty tier on points change
CREATE OR REPLACE FUNCTION update_loyalty_tier()
RETURNS TRIGGER AS $$
DECLARE
    new_tier loyalty_tier;
BEGIN
    -- Calculate new tier based on total points
    new_tier := get_tier_from_points(NEW.total_points);
    
    -- Update tier if changed
    IF NEW.current_tier IS DISTINCT FROM new_tier THEN
        NEW.current_tier := new_tier;
        
        -- Log tier upgrade
        INSERT INTO loyalty_transactions (
            user_id, transaction_type, points, description
        ) VALUES (
            NEW.user_id,
            'TIER_UPGRADE',
            0,
            'Upgraded to ' || new_tier::text
        );
    END IF;
    
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_loyalty_tier
    BEFORE UPDATE ON loyalty_accounts
    FOR EACH ROW
    EXECUTE FUNCTION update_loyalty_tier();

-- Create trigger to process cashback on order completion
CREATE OR REPLACE FUNCTION process_cashback_on_order()
RETURNS TRIGGER AS $$
DECLARE
    user_loyalty loyalty_tier;
    cashback_rate DECIMAL;
    order_value_usd DECIMAL;
    cashback_amount DECIMAL;
    cashback_points DECIMAL;
BEGIN
    -- Only process when order is completed
    IF NEW.status = 'COMPLETED' AND OLD.status != 'COMPLETED' THEN
        -- Get user's loyalty tier
        SELECT current_tier INTO user_loyalty
        FROM loyalty_accounts
        WHERE user_id = NEW.user_id;
        
        -- Calculate cashback
        cashback_rate := get_cashback_rate(COALESCE(user_loyalty, 'NONE'));
        
        -- Get order value in USD
        order_value_usd := NEW.to_amount::DECIMAL * (
            SELECT price_usd::DECIMAL FROM currencies WHERE symbol = NEW.to_currency
        );
        
        cashback_amount := order_value_usd * cashback_rate;
        cashback_points := cashback_amount * 100; -- 1 point = $0.01
        
        -- Create cashback record
        INSERT INTO cashback_transactions (
            user_id,
            order_id,
            order_amount_usd,
            cashback_rate,
            cashback_amount_usd,
            cashback_points,
            status
        ) VALUES (
            NEW.user_id,
            NEW.id,
            order_value_usd,
            cashback_rate,
            cashback_amount,
            cashback_points,
            'CONFIRMED'
        );
        
        -- Update loyalty account
        UPDATE loyalty_accounts
        SET total_points = total_points + cashback_points,
            available_points = available_points + cashback_points,
            lifetime_swaps = lifetime_swaps + 1,
            lifetime_volume_usd = lifetime_volume_usd + order_value_usd
        WHERE user_id = NEW.user_id;
        
        -- Create points transaction
        INSERT INTO loyalty_transactions (
            user_id,
            order_id,
            transaction_type,
            points,
            points_usd_value,
            description
        ) VALUES (
            NEW.user_id,
            NEW.id,
            'EARN',
            cashback_points,
            cashback_amount,
            'Cashback for swap ' || NEW.order_id
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_process_cashback
    AFTER UPDATE ON orders
    FOR EACH ROW
    WHEN (NEW.status = 'COMPLETED')
    EXECUTE FUNCTION process_cashback_on_order();

-- Insert default rewards
INSERT INTO loyalty_rewards (name, description, reward_type, points_cost, tier_required, discount_percent, is_active) VALUES
('5% Fee Discount', 'Get 5% off on all swap fees for next 30 days', 'FEE_DISCOUNT', 1000, 'SILVER', 0.05, true),
('10% Fee Discount', 'Get 10% off on all swap fees for next 30 days', 'FEE_DISCOUNT', 2000, 'GOLD', 0.10, true),
('2x Cashback Boost', 'Double your cashback rate for next 5 swaps', 'CASHBACK_BOOST', 5000, 'GOLD', 0, true),
('VIP Support', 'Priority customer support for 1 month', 'SERVICE', 3000, 'PLATINUM', 0, true),
('Zero Fees Week', 'No swap fees for 7 days', 'FEE_DISCOUNT', 10000, 'DIAMOND', 1.00, true);
