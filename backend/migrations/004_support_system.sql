-- Support System Migration

-- Create support ticket status enum
CREATE TYPE ticket_status AS ENUM (
    'OPEN',
    'PENDING',
    'WAITING_CUSTOMER',
    'RESOLVED',
    'CLOSED',
    'ESCALATED'
);

-- Create support ticket priority enum
CREATE TYPE ticket_priority AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'URGENT'
);

-- Create support ticket category enum
CREATE TYPE ticket_category AS ENUM (
    'GENERAL',
    'ORDER_ISSUE',
    'PAYMENT_ISSUE',
    'TECHNICAL',
    'ACCOUNT',
    'COMPLAINT',
    'FEATURE_REQUEST'
);

-- Create support tickets table
CREATE TABLE support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number VARCHAR(20) UNIQUE NOT NULL,
    
    -- User info
    user_id UUID REFERENCES users(id),
    email VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    
    -- Ticket details
    subject VARCHAR(255) NOT NULL,
    category ticket_category NOT NULL DEFAULT 'GENERAL',
    priority ticket_priority NOT NULL DEFAULT 'MEDIUM',
    status ticket_status NOT NULL DEFAULT 'OPEN',
    
    -- Related order (optional)
    order_id VARCHAR(32) REFERENCES orders(order_id),
    
    -- Assignment
    assigned_to UUID REFERENCES users(id),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE,
    
    -- SLA tracking
    first_response_at TIMESTAMP WITH TIME ZONE,
    sla_deadline TIMESTAMP WITH TIME ZONE,
    sla_breached BOOLEAN DEFAULT false
);

-- Create support messages table
CREATE TABLE support_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    
    -- Message details
    sender_type VARCHAR(20) NOT NULL, -- 'customer', 'agent', 'system'
    sender_id UUID REFERENCES users(id),
    sender_name VARCHAR(100),
    
    content TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT false, -- Internal notes vs customer visible
    
    -- Attachments
    attachments JSONB,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create support agents table
CREATE TABLE support_agents (
    user_id UUID PRIMARY KEY REFERENCES users(id),
    
    -- Agent details
    display_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    
    -- Role and permissions
    role VARCHAR(50) NOT NULL DEFAULT 'AGENT', -- AGENT, SUPERVISOR, ADMIN
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_online BOOLEAN DEFAULT false,
    
    -- Workload
    max_tickets INTEGER DEFAULT 10,
    current_tickets INTEGER DEFAULT 0,
    
    -- Stats
    total_resolved INTEGER DEFAULT 0,
    avg_response_time_minutes INTEGER,
    satisfaction_rating DECIMAL(3, 2),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create knowledge base articles table
CREATE TABLE knowledge_base_articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Article details
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    content TEXT NOT NULL,
    excerpt TEXT,
    
    -- Categorization
    category VARCHAR(100) NOT NULL,
    tags TEXT[],
    
    -- Status
    status VARCHAR(20) DEFAULT 'PUBLISHED', -- DRAFT, PUBLISHED, ARCHIVED
    
    -- Stats
    view_count INTEGER DEFAULT 0,
    helpful_count INTEGER DEFAULT 0,
    not_helpful_count INTEGER DEFAULT 0,
    
    -- SEO
    meta_title VARCHAR(255),
    meta_description TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    published_at TIMESTAMP WITH TIME ZONE
);

-- Create chat sessions table (for live chat)
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Participants
    user_id UUID REFERENCES users(id),
    agent_id UUID REFERENCES users(id),
    
    -- Session details
    status VARCHAR(20) DEFAULT 'WAITING', -- WAITING, ACTIVE, CLOSED
    source VARCHAR(50) DEFAULT 'WEB', -- WEB, MOBILE, API
    
    -- Metadata
    user_ip INET,
    user_agent TEXT,
    initial_url TEXT,
    
    -- Timestamps
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    agent_joined_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE,
    
    -- Quality
    rating INTEGER, -- 1-5
    feedback TEXT
);

-- Create chat messages table
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    
    sender_type VARCHAR(20) NOT NULL, -- 'user', 'agent', 'system'
    sender_id UUID,
    content TEXT NOT NULL,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_tickets_user ON support_tickets(user_id);
CREATE INDEX idx_tickets_status ON support_tickets(status);
CREATE INDEX idx_tickets_assigned ON support_tickets(assigned_to);
CREATE INDEX idx_tickets_created ON support_tickets(created_at);
CREATE INDEX idx_messages_ticket ON support_messages(ticket_id);
CREATE INDEX idx_kb_category ON knowledge_base_articles(category);
CREATE INDEX idx_chat_session_user ON chat_sessions(user_id);
CREATE INDEX idx_chat_messages_session ON chat_messages(session_id);

-- Create function to generate ticket number
CREATE OR REPLACE FUNCTION generate_ticket_number()
RETURNS TRIGGER AS $$
BEGIN
    NEW.ticket_number := 'TKT-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(NEXTVAL('ticket_number_seq')::TEXT, 4, '0');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create sequence for ticket numbers
CREATE SEQUENCE ticket_number_seq START 1;

-- Create trigger for ticket number generation
CREATE TRIGGER trg_generate_ticket_number
    BEFORE INSERT ON support_tickets
    FOR EACH ROW
    EXECUTE FUNCTION generate_ticket_number();

-- Insert sample knowledge base articles
INSERT INTO knowledge_base_articles (title, slug, content, category, status) VALUES
('How to make a swap', 'how-to-make-swap', 'Detailed guide on making cryptocurrency swaps...', 'Getting Started', 'PUBLISHED'),
('Understanding swap fees', 'understanding-swap-fees', 'Explanation of all fees involved in swapping...', 'Fees', 'PUBLISHED'),
('Privacy swap explained', 'privacy-swap-explained', 'Learn about our privacy swap feature...', 'Features', 'PUBLISHED'),
('How long does a swap take', 'swap-processing-time', 'Processing times vary based on blockchain...', 'FAQ', 'PUBLISHED'),
('What if my swap fails', 'failed-swap-help', 'Steps to take if your swap encounters issues...', 'Troubleshooting', 'PUBLISHED');
