# SwapCoin Makefile

.PHONY: help setup dev build test deploy clean

# Default target
help:
	@echo "SwapCoin Development Commands"
	@echo ""
	@echo "Setup:"
	@echo "  make setup          - Setup development environment"
	@echo "  make infra-up       - Start infrastructure (docker)"
	@echo "  make infra-down     - Stop infrastructure"
	@echo ""
	@echo "Development:"
	@echo "  make dev            - Start all services in development mode"
	@echo "  make dev-api        - Start API service only"
	@echo "  make dev-web        - Start Web frontend only"
	@echo "  make dev-mobile     - Start Mobile app"
	@echo ""
	@echo "Build:"
	@echo "  make build          - Build all services"
	@echo "  make build-backend  - Build backend services"
	@echo "  make build-frontend - Build frontend"
	@echo ""
	@echo "Test:"
	@echo "  make test           - Run all tests"
	@echo "  make test-backend   - Run backend tests"
	@echo "  make test-frontend  - Run frontend tests"
	@echo ""
	@echo "Database:"
	@echo "  make migrate        - Run database migrations"
	@echo "  make migrate-create - Create new migration"
	@echo ""
	@echo "Deploy:"
	@echo "  make deploy-local   - Deploy to local Kubernetes"
	@echo "  make deploy-prod    - Deploy to production"
	@echo ""
	@echo "Maintenance:"
	@echo "  make clean          - Clean build artifacts"
	@echo "  make logs           - View all logs"

# Setup
setup:
	@echo "Setting up development environment..."
	@rustup component add clippy rustfmt
	@cargo install sqlx-cli cargo-watch
	@cd frontend && npm install
	@cd mobile && npm install
	@echo "Setup complete!"

# Infrastructure
infra-up:
	@docker-compose up -d postgres redis zookeeper kafka clickhouse
	@echo "Waiting for services to be ready..."
	@sleep 5

infra-down:
	@docker-compose down

infra-logs:
	@docker-compose logs -f

# Development
dev: infra-up
	@make -j3 dev-api dev-pricing dev-web

dev-api:
	@cd backend && cargo watch -x "run --package swapcoin-api"

dev-pricing:
	@cd backend && cargo watch -x "run --package swapcoin-pricing"

dev-wallet:
	@cd backend && cargo watch -x "run --package swapcoin-wallet"

dev-web:
	@cd frontend && npm run dev

dev-mobile:
	@cd mobile && npm start

# Build
build: build-backend build-frontend build-mobile

build-backend:
	@cd backend && cargo build --release

build-frontend:
	@cd frontend && npm run build

build-mobile:
	@cd mobile && npx expo prebuild

# Test
test: test-backend test-frontend

test-backend:
	@cd backend && cargo test

test-frontend:
	@cd frontend && npm test

# Database
migrate:
	@cd backend && sqlx migrate run

migrate-create:
	@cd backend && sqlx migrate add $(name)

migrate-revert:
	@cd backend && sqlx migrate revert

# Docker
docker-build:
	@docker-compose build

docker-push:
	@docker-compose push

# Deploy
deploy-local:
	@kubectl apply -f k8s/overlays/local

deploy-prod:
	@kubectl apply -f k8s/overlays/production

# Logs
logs:
	@docker-compose logs -f

logs-api:
	@docker-compose logs -f api

logs-web:
	@docker-compose logs -f web

# Clean
clean:
	@cd backend && cargo clean
	@cd frontend && rm -rf .next node_modules
	@cd mobile && rm -rf node_modules ios android
	@docker-compose down -v

# Mobile builds
build-ios:
	@cd mobile && npx eas build --platform ios --profile production

build-android:
	@cd mobile && npx eas build --platform android --profile production

# Utilities
fmt:
	@cd backend && cargo fmt
	@cd frontend && npx prettier --write .

lint:
	@cd backend && cargo clippy
	@cd frontend && npm run lint
