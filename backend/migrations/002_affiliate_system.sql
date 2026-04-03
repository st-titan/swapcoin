-- Affiliate System Migration

-- Create affiliate commission tiers
CREATE TYPE affiliate_tier AS ENUM (
    'BRONZE',    -- 0-10 referrals
    'SILVER',    -- 10-50 referrals
    'GOLD',      -- 50-200 referrals
    'PLATINUM',  -- 200+ referrals
    'DIAMOND'    -- Special partners
);

-- Create affiliate transactions table
CREATE TABLE affiliate_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    affiliate_code VARCHAR(20) NOT NULL,
    referred_user_id UUID REFERENCES users(id),
    order_id UUID REFERENCES orders(id),
    
    -- Commission details
    order_amount_usd DECIMAL(20, 8) NOT NULL,
    commission_rate DECIMAL(5, 4) NOT NULL DEFAULT 0.0025, -- 0.25%
    commission_amount_usd DECIMAL(20, 8) NOT NULL,
    
    -- Status
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, CONFIRMED, PAID
    paid_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create affiliate stats summary table
CREATE TABLE affiliate_stats (
    affiliate_code VARCHAR(20) PRIMARY KEY REFERENCES users(affiliate_code),
    
    -- Stats
    total_referrals INTEGER DEFAULT 0,
    total_orders INTEGER DEFAULT 0,
    total_volume_usd DECIMAL(20, 8) DEFAULT 0,
    total_commission_usd DECIMAL(20, 8) DEFAULT 0,
    pending_commission_usd DECIMAL(20, 8) DEFAULT 0,
    paid_commission_usd DECIMAL(20, 8) DEFAULT 0,
    
    -- Tier
    current_tier affiliate_tier DEFAULT 'BRONZE',
    
    -- Time tracking
    last_referral_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create affiliate payouts table
CREATE TABLE affiliate_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    affiliate_code VARCHAR(20) NOT NULL REFERENCES users(affiliate_code),
    
    -- Payout details
    amount_usd DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'USDC',
    destination_address VARCHAR(100) NOT NULL,
    
    -- Status
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, PROCESSING, COMPLETED, FAILED
    tx_hash VARCHAR(100),
    
    -- Timestamps
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    notes TEXT
);

-- Create indexes
CREATE INDEX idx_affiliate_txs_code ON affiliate_transactions(affiliate_code);
CREATE INDEX idx_affiliate_txs_status ON affiliate_transactions(status);
CREATE INDEX idx_affiliate_payouts_code ON affiliate_payouts(affiliate_code);
CREATE INDEX idx_affiliate_payouts_status ON affiliate_payouts(status);

-- Create function to calculate commission rate based on tier
CREATE OR REPLACE FUNCTION get_commission_rate(tier affiliate_tier)
RETURNS DECIMAL AS $$
BEGIN
    RETURN CASE tier
        WHEN 'BRONZE' THEN 0.0025    -- 0.25%
        WHEN 'SILVER' THEN 0.0030    -- 0.30%
        WHEN 'GOLD' THEN 0.0040      -- 0.40%
        WHEN 'PLATINUM' THEN 0.0050  -- 0.50%
        WHEN 'DIAMOND' THEN 0.0075   -- 0.75%
    END;
END;
$$ LANGUAGE plpgsql;

-- Create function to update affiliate tier
CREATE OR REPLACE FUNCTION update_affiliate_tier(p_code VARCHAR(20))
RETURNS VOID AS $$
DECLARE
    v_referrals INTEGER;
    v_new_tier affiliate_tier;
BEGIN
    -- Get current stats
    SELECT total_referrals INTO v_referrals
    FROM affiliate_stats
    WHERE affiliate_code = p_code;
    
    -- Determine new tier
    v_new_tier := CASE
        WHEN v_referrals >= 200 THEN 'PLATINUM'
        WHEN v_referrals >= 50 THEN 'GOLD'
        WHEN v_referrals >= 10 THEN 'SILVER'
        ELSE 'BRONZE'
    END;
    
    -- Update tier
    UPDATE affiliate_stats
    SET current_tier = v_new_tier,
        updated_at = NOW()
    WHERE affiliate_code = p_code;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update affiliate stats on new transaction
CREATE OR REPLACE FUNCTION update_affiliate_stats_on_tx()
RETURNS TRIGGER AS $$
BEGIN
    -- Insert or update affiliate_stats
    INSERT INTO affiliate_stats (
        affiliate_code,
        total_orders,
        total_volume_usd,
        total_commission_usd,
        pending_commission_usd,
        last_referral_at
    ) VALUES (
        NEW.affiliate_code,
        1,
        NEW.order_amount_usd,
        NEW.commission_amount_usd,
        NEW.commission_amount_usd,
        NOW()
    )
    ON CONFLICT (affiliate_code) DO UPDATE SET
        total_orders = affiliate_stats.total_orders + 1,
        total_volume_usd = affiliate_stats.total_volume_usd + NEW.order_amount_usd,
        total_commission_usd = affiliate_stats.total_commission_usd + NEW.commission_amount_usd,
        pending_commission_usd = affiliate_stats.pending_commission_usd + NEW.commission_amount_usd,
        last_referral_at = NOW(),
        updated_at = NOW();
    
    -- Update tier
    PERFORM update_affiliate_tier(NEW.affiliate_code);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_affiliate_stats
    AFTER INSERT ON affiliate_transactions
    FOR EACH ROW
    EXECUTE FUNCTION update_affiliate_stats_on_tx();
