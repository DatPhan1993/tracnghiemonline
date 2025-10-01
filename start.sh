#!/bin/bash

# ========================================
# SCRIPT KHỞI ĐỘNG NHANH CHO DOCKER
# ========================================

echo "🚀 Khởi động Website Thi Trắc Nghiệm với Docker..."
echo ""

# Kiểm tra Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker chưa được cài đặt!"
    echo "Vui lòng cài đặt Docker: https://docs.docker.com/get-docker/"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose chưa được cài đặt!"
    echo "Vui lòng cài đặt Docker Compose: https://docs.docker.com/compose/install/"
    exit 1
fi

# Kiểm tra file .env
if [ ! -f ".env" ]; then
    echo "⚠️  File .env không tồn tại!"
    echo "📋 Tạo file .env từ template..."
    cp env.example .env
    echo "✅ Đã tạo file .env"
    echo ""
    echo "🔧 Vui lòng chỉnh sửa file .env với thông tin của bạn:"
    echo "   - JWT_SECRET: Tạo key mạnh"
    echo "   - GROQ_API_KEY: Lấy từ https://console.groq.com/"
    echo "   - DB_PASSWORD: Thay đổi password database"
    echo ""
    read -p "Nhấn Enter để tiếp tục sau khi đã chỉnh sửa .env..."
fi

# Dừng containers cũ (nếu có)
echo "🛑 Dừng containers cũ..."
docker-compose down

# Build và khởi động
echo "🔨 Build và khởi động containers..."
docker-compose up --build -d

# Đợi services khởi động
echo "⏳ Đợi services khởi động..."
sleep 10

# Kiểm tra trạng thái
echo "📊 Kiểm tra trạng thái services..."
docker-compose ps

echo ""
echo "🎉 Khởi động hoàn tất!"
echo ""
echo "🌐 Truy cập ứng dụng:"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:3001"
echo ""
echo "👑 Tài khoản admin mặc định:"
echo "   Email: admin@system.com"
echo "   Password: admin123"
echo ""
echo "📋 Các lệnh hữu ích:"
echo "   Xem logs: docker-compose logs -f"
echo "   Dừng: docker-compose down"
echo "   Restart: docker-compose restart"
echo ""
echo "📖 Xem hướng dẫn chi tiết: DOCKER_SETUP.md"
