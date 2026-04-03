-- Create custom types
CREATE TYPE order_status AS ENUM (
    'CREATED',
    'PENDING_PAYMENT',
    'DEPOSIT_CONFIRMED',
    'SWAPPING',
    'SENDING',
    'COMPLETED',
    'EXPIRED',
    'REFUNDED',
    'FAILED'
);

CREATE TYPE privacy_level AS ENUM (
    'STANDARD',
    'ENHANCED',
    'MAXIMUM'
);

CREATE TYPE mixing_protocol AS ENUM (
    'TORNADO_CASH',
    'COINJOIN',
    'COINPARTY',
    'INTERNAL_POOL'
);

CREATE TYPE mixing_status AS ENUM (
    'PENDING',
    'DEPOSITED',
    'MIXING',
    'COMPLETED',
    'FAILED',
    'EXPIRED'
);

-- Create currencies table
CREATE TABLE currencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    symbol VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    network VARCHAR(50) NOT NULL,
    contract_address VARCHAR(100),
    decimals INTEGER NOT NULL DEFAULT 18,
    min_amount VARCHAR(50) NOT NULL DEFAULT '0.001',
    max_amount VARCHAR(50) NOT NULL DEFAULT '1000000',
    is_active BOOLEAN NOT NULL DEFAULT true,
    icon_url VARCHAR(500),
    price_usd VARCHAR(50) NOT NULL DEFAULT '0',
    change_24h VARCHAR(20) NOT NULL DEFAULT '0',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create orders table
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id VARCHAR(32) UNIQUE NOT NULL,
    status order_status NOT NULL DEFAULT 'CREATED',
    
    -- Currency info
    from_currency VARCHAR(20) NOT NULL,
    from_network VARCHAR(50) NOT NULL,
    to_currency VARCHAR(20) NOT NULL,
    to_network VARCHAR(50) NOT NULL,
    
    -- Amounts
    from_amount VARCHAR(50) NOT NULL,
    to_amount VARCHAR(50),
    exchange_rate VARCHAR(50),
    service_fee VARCHAR(50),
    network_fee VARCHAR(50),
    
    -- Addresses
    deposit_address VARCHAR(100) NOT NULL,
    recipient_address VARCHAR(100) NOT NULL,
    refund_address VARCHAR(100),
    
    -- Transaction hashes
    deposit_tx_hash VARCHAR(100),
    deposit_confirmations INTEGER DEFAULT 0,
    payout_tx_hash VARCHAR(100),
    payout_confirmations INTEGER DEFAULT 0,
    
    -- Privacy features
    privacy_level privacy_level,
    anonymity_score INTEGER,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    -- User info
    user_id UUID,
    affiliate_code VARCHAR(20),
    
    -- Metadata
    ip_address INET,
    user_agent TEXT,
    metadata JSONB
);

-- Create mixing_sessions table
CREATE TABLE mixing_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(50) UNIQUE NOT NULL,
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    
    protocol mixing_protocol NOT NULL,
    status mixing_status NOT NULL DEFAULT 'PENDING',
    
    deposit_address VARCHAR(100) NOT NULL,
    deposit_tx_hash VARCHAR(100),
    withdraw_address VARCHAR(100),
    withdraw_tx_hash VARCHAR(100),
    
    current_anonymity_set INTEGER DEFAULT 0,
    target_anonymity_set INTEGER DEFAULT 10,
    progress_percent INTEGER DEFAULT 0,
    
    estimated_completion TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Create users table (optional registration)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_address VARCHAR(100) UNIQUE,
    email VARCHAR(255) UNIQUE,
    
    affiliate_code VARCHAR(20) UNIQUE,
    referred_by UUID REFERENCES users(id),
    
    total_swaps INTEGER DEFAULT 0,
    total_volume VARCHAR(50) DEFAULT '0',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_active_at TIMESTAMP WITH TIME ZONE
);

-- Create price_history table
CREATE TABLE price_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    symbol VARCHAR(20) NOT NULL,
    price_usd VARCHAR(50) NOT NULL,
    volume_24h VARCHAR(50),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create push_tokens table for notifications
CREATE TABLE push_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token VARCHAR(500) NOT NULL UNIQUE,
    platform VARCHAR(20) NOT NULL, -- 'ios', 'android', 'web'
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_orders_order_id ON orders(order_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_deposit_address ON orders(deposit_address);

CREATE INDEX idx_mixing_sessions_order_id ON mixing_sessions(order_id);
CREATE INDEX idx_mixing_sessions_status ON mixing_sessions(status);

CREATE INDEX idx_price_history_symbol ON price_history(symbol);
CREATE INDEX idx_price_history_timestamp ON price_history(timestamp);

-- Insert sample currencies
INSERT INTO currencies (symbol, name, network, icon_url, price_usd, change_24h) VALUES
('ETH', 'Ethereum', 'ethereum', 'https://assets.coingecko.com/coins/images/279/small/ethereum.png', '3500.00', '5.2'),
('BTC', 'Bitcoin', 'bitcoin', 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png', '65000.00', '3.8'),
('USDT', 'Tether', 'ethereum', 'https://assets.coingecko.com/coins/images/325/small/Tether.png', '1.00', '0.1'),
('USDC', 'USD Coin', 'ethereum', 'https://assets.coingecko.com/coins/images/6319/small/USD_Coin_icon.png', '1.00', '0.0'),
('BNB', 'BNB', 'bsc', 'https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png', '600.00', '2.5'),
('SOL', 'Solana', 'solana', 'https://assets.coingecko.com/coins/images/4128/small/solana.png', '150.00', '8.3'),
('MATIC', 'Polygon', 'polygon', 'https://assets.coingecko.com/coins/images/4713/small/matic-token-icon.png', '0.85', '-1.2'),
('ARB', 'Arbitrum', 'ethereum', 'https://assets.coingecko.com/coins/images/16547/small/photo_2023-03-29_21.47.00.jpeg', '1.20', '4.5');
