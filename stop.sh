#!/bin/bash

# ========================================
# SCRIPT DỪNG DOCKER CONTAINERS
# ========================================

echo "🛑 Dừng Website Thi Trắc Nghiệm..."

# Dừng tất cả containers
docker-compose down

echo "✅ Đã dừng tất cả containers!"

# Hỏi có muốn xóa volumes không
echo ""
read -p "🗑️  Bạn có muốn xóa tất cả dữ liệu (volumes)? [y/N]: " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "⚠️  Đang xóa tất cả dữ liệu..."
    docker-compose down -v
    echo "🗑️  Đã xóa tất cả dữ liệu!"
else
    echo "💾 Dữ liệu được giữ lại."
fi

echo ""
echo "📋 Các lệnh hữu ích khác:"
echo "   Khởi động lại: ./start.sh"
echo "   Xem logs: docker-compose logs -f"
echo "   Xem trạng thái: docker-compose ps"
