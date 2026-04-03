use sqlx::{PgPool, Row};
use tracing::info;

use crate::types::*;

pub struct SupportService {
    db: PgPool,
}

impl SupportService {
    pub fn new(db: PgPool) -> Self {
        Self { db }
    }

    /// Create a new support ticket
    pub async fn create_ticket(&self, request: CreateTicketRequest) -> anyhow::Result<SupportTicket> {
        let row = sqlx::query(
            r#"
            INSERT INTO support_tickets 
            (user_id, email, name, subject, category, priority, order_id)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id, ticket_number, user_id, email, name, subject, category, priority, status, order_id, created_at, updated_at
            "#
        )
        .bind(request.user_id)
        .bind(request.email)
        .bind(request.name)
        .bind(request.subject)
        .bind(request.category)
        .bind(TicketPriority::Medium)
        .bind(request.order_id)
        .fetch_one(&self.db)
        .await?;

        let ticket = SupportTicket {
            id: row.get::<uuid::Uuid, _>("id").to_string(),
            ticket_number: row.get("ticket_number"),
            user_id: row.get::<Option<uuid::Uuid>, _>("user_id").map(|u| u.to_string()),
            email: row.get("email"),
            name: row.get("name"),
            subject: row.get("subject"),
            category: row.get("category"),
            priority: row.get("priority"),
            status: row.get("status"),
            order_id: row.get("order_id"),
            assigned_to: None,
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
            resolved_at: None,
        };

        // Add initial message
        sqlx::query(
            "INSERT INTO support_messages (ticket_id, sender_type, content) VALUES ($1, 'customer', $2)"
        )
        .bind(&ticket.id)
        .bind(request.content)
        .execute(&self.db)
        .await?;

        info!("Created support ticket {}: {}", ticket.ticket_number, ticket.subject);

        Ok(ticket)
    }

    /// Get ticket by ID
    pub async fn get_ticket(&self, ticket_id: &str) -> anyhow::Result<SupportTicket> {
        let row = sqlx::query(
            "SELECT * FROM support_tickets WHERE id = $1"
        )
        .bind(ticket_id)
        .fetch_one(&self.db)
        .await?;

        Ok(SupportTicket {
            id: row.get::<uuid::Uuid, _>("id").to_string(),
            ticket_number: row.get("ticket_number"),
            user_id: row.get::<Option<uuid::Uuid>, _>("user_id").map(|u| u.to_string()),
            email: row.get("email"),
            name: row.get("name"),
            subject: row.get("subject"),
            category: row.get("category"),
            priority: row.get("priority"),
            status: row.get("status"),
            order_id: row.get("order_id"),
            assigned_to: row.get::<Option<uuid::Uuid>, _>("assigned_to").map(|u| u.to_string()),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
            resolved_at: row.get("resolved_at"),
        })
    }

    /// Get ticket messages
    pub async fn get_messages(&self, ticket_id: &str) -> anyhow::Result<Vec<SupportMessage>> {
        let rows = sqlx::query(
            "SELECT * FROM support_messages WHERE ticket_id = $1 ORDER BY created_at ASC"
        )
        .bind(ticket_id)
        .fetch_all(&self.db)
        .await?;

        Ok(rows.into_iter().map(|r| SupportMessage {
            id: r.get::<uuid::Uuid, _>("id").to_string(),
            ticket_id: r.get::<uuid::Uuid, _>("ticket_id").to_string(),
            sender_type: r.get("sender_type"),
            sender_id: r.get::<Option<uuid::Uuid>, _>("sender_id").map(|u| u.to_string()),
            sender_name: r.get("sender_name"),
            content: r.get("content"),
            is_internal: r.get("is_internal"),
            created_at: r.get("created_at"),
        }).collect())
    }

    /// Add message to ticket
    pub async fn add_message(&self, request: AddMessageRequest) -> anyhow::Result<SupportMessage> {
        let row = sqlx::query(
            r#"
            INSERT INTO support_messages 
            (ticket_id, sender_type, sender_id, content)
            VALUES ($1, $2, $3, $4)
            RETURNING *
            "#
        )
        .bind(&request.ticket_id)
        .bind(&request.sender_type)
        .bind(request.sender_id)
        .bind(&request.content)
        .fetch_one(&self.db)
        .await?;

        // Update ticket updated_at
        sqlx::query("UPDATE support_tickets SET updated_at = NOW() WHERE id = $1")
            .bind(&request.ticket_id)
            .execute(&self.db)
            .await?;

        Ok(SupportMessage {
            id: row.get::<uuid::Uuid, _>("id").to_string(),
            ticket_id: row.get::<uuid::Uuid, _>("ticket_id").to_string(),
            sender_type: row.get("sender_type"),
            sender_id: row.get::<Option<uuid::Uuid>, _>("sender_id").map(|u| u.to_string()),
            sender_name: row.get("sender_name"),
            content: row.get("content"),
            is_internal: row.get("is_internal"),
            created_at: row.get("created_at"),
        })
    }

    /// Search knowledge base
    pub async fn search_kb(&self, query: &str) -> anyhow::Result<Vec<KnowledgeBaseArticle>> {
        let pattern = format!("%{}%", query.to_lowercase());
        
        let rows = sqlx::query(
            r#"
            SELECT id, title, slug, content, category, tags, view_count, helpful_count, created_at
            FROM knowledge_base_articles 
            WHERE status = 'PUBLISHED'
            AND (LOWER(title) LIKE $1 OR LOWER(content) LIKE $1)
            ORDER BY view_count DESC
            LIMIT 10
            "#
        )
        .bind(&pattern)
        .fetch_all(&self.db)
        .await?;

        Ok(rows.into_iter().map(|r| KnowledgeBaseArticle {
            id: r.get::<uuid::Uuid, _>("id").to_string(),
            title: r.get("title"),
            slug: r.get("slug"),
            content: r.get("content"),
            excerpt: Some(r.get::<String, _>("content").chars().take(200).collect::<String>()),
            category: r.get("category"),
            tags: vec![],
            view_count: r.get("view_count"),
            helpful_count: r.get("helpful_count"),
            created_at: r.get("created_at"),
        }).collect())
    }

    /// Get user's tickets
    pub async fn get_user_tickets(&self, user_id: &str) -> anyhow::Result<Vec<SupportTicket>> {
        let rows = sqlx::query(
            "SELECT * FROM support_tickets WHERE user_id = $1 ORDER BY created_at DESC"
        )
        .bind(user_id)
        .fetch_all(&self.db)
        .await?;

        Ok(rows.into_iter().map(|r| SupportTicket {
            id: r.get::<uuid::Uuid, _>("id").to_string(),
            ticket_number: r.get("ticket_number"),
            user_id: r.get::<Option<uuid::Uuid>, _>("user_id").map(|u| u.to_string()),
            email: r.get("email"),
            name: r.get("name"),
            subject: r.get("subject"),
            category: r.get("category"),
            priority: r.get("priority"),
            status: r.get("status"),
            order_id: r.get("order_id"),
            assigned_to: r.get::<Option<uuid::Uuid>, _>("assigned_to").map(|u| u.to_string()),
            created_at: r.get("created_at"),
            updated_at: r.get("updated_at"),
            resolved_at: r.get("resolved_at"),
        }).collect())
    }
}
