# 🐳 Website Thi Trắc Nghiệm - Docker Setup

## 📋 Tổng quan

Đây là hệ thống thi trắc nghiệm trực tuyến hoàn chỉnh được containerized với Docker, bao gồm:

- **Frontend:** React.js với Nginx
- **Backend:** Node.js/Express API
- **Database:** MySQL 8.0
- **AI Integration:** GROQ API cho tạo câu hỏi tự động

## 🚀 Khởi động nhanh

### 1. Cài đặt Docker
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install docker.io docker-compose

# macOS
brew install docker docker-compose

# Windows
# Tải Docker Desktop từ https://docker.com
```

### 2. Clone và khởi động
```bash
# Clone repository
git clone <repository-url>
cd websiteNhom2

# Khởi động với 1 lệnh
./start.sh
```

### 3. Truy cập ứng dụng
- **Website:** http://localhost:3000
- **API:** http://localhost:3001

**Tài khoản admin mặc định:**
- Email: `admin@system.com`
- Password: `admin123`

## 🏗️ Kiến trúc Docker

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (Nginx)       │◄──►│   (Node.js)     │◄──►│   (MySQL)       │
│   Port: 3000    │    │   Port: 3001    │    │   Port: 3306    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 📁 Cấu trúc files

```
/
├── docker-compose.yml          # Main Docker Compose
├── start.sh                   # Script khởi động nhanh
├── stop.sh                    # Script dừng
├── env.example                # Template environment variables
├── DOCKER_SETUP.md           # Hướng dẫn chi tiết
├── backend/
│   ├── Dockerfile            # Backend Docker image
│   ├── wait-for-db.js        # Script đợi database
│   └── ...
├── frontend/
│   ├── Dockerfile            # Frontend Docker image
│   ├── nginx.conf            # Nginx configuration
│   └── ...
└── database/
    └── complete_schema.sql   # Database schema
```

## 🔧 Cấu hình

### Environment Variables
```bash
# Copy template
cp env.example .env

# Chỉnh sửa các giá trị quan trọng:
DB_PASSWORD=your_secure_password
JWT_SECRET=your_jwt_secret_key
GROQ_API_KEY=your_groq_api_key
```

### Ports
- **3000:** Frontend (Nginx)
- **3001:** Backend API
- **3306:** MySQL Database

## 🎯 Tính năng chính

### 👥 Quản lý người dùng
- Đăng ký/Đăng nhập
- 3 roles: Admin, Giáo viên, Học sinh
- Xác thực JWT

### 📚 Quản lý nội dung
- **Admin:** Quản lý người dùng, môn học, cấu hình hệ thống
- **Giáo viên:** Tạo câu hỏi, đề thi, giao bài, xem kết quả
- **Học sinh:** Làm bài thi, xem lịch sử, thống kê cá nhân

### 🤖 AI Integration
- Tạo câu hỏi tự động với GROQ API
- Hỗ trợ công thức toán học
- Xử lý file Word (.docx)

### 🔀 Xáo trộn đề thi
- Tạo nhiều mã đề từ cùng 1 bộ câu hỏi
- Xáo trộn thứ tự câu hỏi và đáp án
- Hỗ trợ chọn câu hỏi từ ngân hàng

## 📊 Monitoring

### Logs
```bash
# Tất cả logs
docker-compose logs -f

# Logs theo service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mysql
```

### Health Check
```bash
# Kiểm tra trạng thái
docker-compose ps

# Resource usage
docker stats
```

## 🔒 Bảo mật

### Production Checklist
- [ ] Thay đổi passwords mặc định
- [ ] Sử dụng JWT secret mạnh
- [ ] Cấu hình firewall
- [ ] Backup database thường xuyên
- [ ] Monitor logs

### Security Headers
- X-Frame-Options: SAMEORIGIN
- X-Content-Type-Options: nosniff
- X-XSS-Protection: 1; mode=block
- Referrer-Policy: strict-origin-when-cross-origin

## 🛠️ Troubleshooting

### Lỗi thường gặp

**1. Port conflicts:**
```bash
# Kiểm tra port đang sử dụng
netstat -tulpn | grep :3000
netstat -tulpn | grep :3001
netstat -tulpn | grep :3306
```

**2. Database connection failed:**
```bash
# Kiểm tra MySQL logs
docker-compose logs mysql

# Test connection
docker-compose exec backend node -e "require('./config/database')"
```

**3. Out of memory:**
```bash
# Kiểm tra memory usage
docker stats

# Tăng memory limit
# Trong docker-compose.yml:
# deploy:
#   resources:
#     limits:
#       memory: 2G
```

## 📈 Performance

### Optimization Tips
- Sử dụng connection pooling
- Enable gzip compression
- Cache static assets
- Optimize database queries
- Monitor resource usage

### Scaling
```bash
# Scale backend services
docker-compose up --scale backend=3

# Load balancer configuration
# (Cần cấu hình thêm Nginx upstream)
```

## 🔄 Updates

### Application Updates
```bash
# Pull latest code
git pull

# Rebuild và restart
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Database Migrations
```bash
# Backup trước khi migrate
docker-compose exec mysql mysqldump -u thi_user -p thi_trac_nghiem > backup.sql

# Apply migration
docker-compose exec mysql mysql -u thi_user -p thi_trac_nghiem < migration.sql
```

## 📞 Support

### Debug Commands
```bash
# Vào container
docker-compose exec backend sh
docker-compose exec mysql mysql -u thi_user -p thi_trac_nghiem

# Restart service
docker-compose restart backend

# Rebuild service
docker-compose build --no-cache backend
```

### Useful Links
- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Reference](https://docs.docker.com/compose/)
- [MySQL Docker Hub](https://hub.docker.com/_/mysql)
- [Node.js Docker Hub](https://hub.docker.com/_/node)

---

## 📝 Quick Commands

```bash
# Khởi động
./start.sh

# Dừng
./stop.sh

# Xem logs
docker-compose logs -f

# Restart
docker-compose restart

# Rebuild
docker-compose build --no-cache

# Clean up
docker-compose down -v
docker system prune -a
```

**Chúc bạn sử dụng thành công! 🎉**
