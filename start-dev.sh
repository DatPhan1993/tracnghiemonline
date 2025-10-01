#!/bin/bash

# ========================================
# SCRIPT KHỞI ĐỘNG DEVELOPMENT MODE
# ========================================

echo "🚀 Khởi động Website Thi Trắc Nghiệm - Development Mode..."
echo ""

# Kiểm tra Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker chưa được cài đặt!"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose chưa được cài đặt!"
    exit 1
fi

# Kiểm tra file .env
if [ ! -f ".env" ]; then
    echo "⚠️  File .env không tồn tại!"
    echo "📋 Tạo file .env từ template..."
    cp env.example .env
    echo "✅ Đã tạo file .env"
fi

# Dừng containers cũ
echo "🛑 Dừng containers cũ..."
docker-compose -f docker-compose.dev.yml down

# Build và khởi động development
echo "🔨 Build và khởi động development containers..."
docker-compose -f docker-compose.dev.yml up --build -d

# Đợi services khởi động
echo "⏳ Đợi services khởi động..."
sleep 15

# Kiểm tra trạng thái
echo "📊 Kiểm tra trạng thái services..."
docker-compose -f docker-compose.dev.yml ps

echo ""
echo "🎉 Development mode đã khởi động!"
echo ""
echo "🌐 Truy cập ứng dụng:"
echo "   Frontend: http://localhost:3000 (Hot reload enabled)"
echo "   Backend API: http://localhost:3001 (Hot reload enabled)"
echo "   Database: localhost:3307"
echo ""
echo "👑 Tài khoản admin mặc định:"
echo "   Email: admin@system.com"
echo "   Password: admin123"
echo ""
echo "📋 Development Commands:"
echo "   Xem logs: docker-compose -f docker-compose.dev.yml logs -f"
echo "   Dừng: docker-compose -f docker-compose.dev.yml down"
echo "   Restart: docker-compose -f docker-compose.dev.yml restart"
echo ""
echo "🔄 Hot Reload:"
echo "   - Thay đổi code sẽ tự động reload"
echo "   - Frontend: React Fast Refresh"
echo "   - Backend: Nodemon"
