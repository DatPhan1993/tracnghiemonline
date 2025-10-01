# ========================================
# MAKEFILE CHO WEBSITE THI TRẮC NGHIỆM
# ========================================

.PHONY: help build up down restart logs clean dev prod

# Default target
help:
	@echo "🚀 Website Thi Trắc Nghiệm - Docker Commands"
	@echo ""
	@echo "📋 Available commands:"
	@echo "  make prod      - Khởi động production mode"
	@echo "  make dev       - Khởi động development mode"
	@echo "  make build     - Build tất cả images"
	@echo "  make up        - Khởi động containers"
	@echo "  make down      - Dừng containers"
	@echo "  make restart   - Restart containers"
	@echo "  make logs      - Xem logs"
	@echo "  make clean     - Xóa tất cả containers và volumes"
	@echo "  make help      - Hiển thị help này"
	@echo ""
	@echo "🔧 Setup commands:"
	@echo "  make setup     - Setup ban đầu"
	@echo "  make backup    - Backup database"
	@echo "  make restore   - Restore database"

# Production commands
prod:
	@echo "🚀 Khởi động Production Mode..."
	@./start.sh

dev:
	@echo "🔧 Khởi động Development Mode..."
	@./start-dev.sh

# Docker commands
build:
	@echo "🔨 Building Docker images..."
	@docker-compose build --no-cache

up:
	@echo "⬆️  Starting containers..."
	@docker-compose up -d

down:
	@echo "⬇️  Stopping containers..."
	@docker-compose down

restart:
	@echo "🔄 Restarting containers..."
	@docker-compose restart

logs:
	@echo "📋 Showing logs..."
	@docker-compose logs -f

# Development commands
build-dev:
	@echo "🔨 Building Development images..."
	@docker-compose -f docker-compose.dev.yml build --no-cache

up-dev:
	@echo "⬆️  Starting development containers..."
	@docker-compose -f docker-compose.dev.yml up -d

down-dev:
	@echo "⬇️  Stopping development containers..."
	@docker-compose -f docker-compose.dev.yml down

logs-dev:
	@echo "📋 Showing development logs..."
	@docker-compose -f docker-compose.dev.yml logs -f

# Setup commands
setup:
	@echo "🔧 Setting up environment..."
	@if [ ! -f ".env" ]; then \
		cp env.example .env; \
		echo "✅ Created .env file"; \
		echo "⚠️  Please edit .env with your configuration"; \
	else \
		echo "✅ .env file already exists"; \
	fi
	@echo "🐳 Starting containers..."
	@make up

# Database commands
backup:
	@echo "💾 Backing up database..."
	@docker-compose exec mysql mysqldump -u thi_user -p thi_trac_nghiem > backup_$(shell date +%Y%m%d_%H%M%S).sql
	@echo "✅ Database backed up successfully"

restore:
	@echo "📥 Restoring database..."
	@read -p "Enter backup file path: " file; \
	docker-compose exec -T mysql mysql -u thi_user -p thi_trac_nghiem < $$file
	@echo "✅ Database restored successfully"

# Cleanup commands
clean:
	@echo "🧹 Cleaning up..."
	@docker-compose down -v
	@docker system prune -f
	@echo "✅ Cleanup completed"

clean-all:
	@echo "🧹 Cleaning up everything..."
	@docker-compose down -v --rmi all
	@docker system prune -af
	@echo "✅ Complete cleanup completed"

# Status commands
status:
	@echo "📊 Container status:"
	@docker-compose ps

status-dev:
	@echo "📊 Development container status:"
	@docker-compose -f docker-compose.dev.yml ps

# Shell access
shell-backend:
	@echo "🐚 Accessing backend container..."
	@docker-compose exec backend sh

shell-frontend:
	@echo "🐚 Accessing frontend container..."
	@docker-compose exec frontend sh

shell-db:
	@echo "🐚 Accessing database container..."
	@docker-compose exec mysql mysql -u thi_user -p thi_trac_nghiem

# Quick commands
quick-start:
	@echo "⚡ Quick start..."
	@make setup
	@make up
	@echo "✅ Application started at http://localhost:3000"

quick-stop:
	@echo "⚡ Quick stop..."
	@make down
	@echo "✅ Application stopped"

# Health check
health:
	@echo "🏥 Checking application health..."
	@curl -f http://localhost:3000 > /dev/null 2>&1 && echo "✅ Frontend: OK" || echo "❌ Frontend: Failed"
	@curl -f http://localhost:3001 > /dev/null 2>&1 && echo "✅ Backend: OK" || echo "❌ Backend: Failed"
	@docker-compose exec mysql mysqladmin ping > /dev/null 2>&1 && echo "✅ Database: OK" || echo "❌ Database: Failed"
