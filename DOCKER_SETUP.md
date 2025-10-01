# 🐳 Docker Setup cho Website Thi Trắc Nghiệm

## 📋 Tổng quan

Docker setup này bao gồm:
- **MySQL 8.0** - Database
- **Node.js Backend** - API server
- **React Frontend** - Web application
- **Nginx** - Reverse proxy và static file serving

## 🚀 Cài đặt và chạy

### 1. Yêu cầu hệ thống
- Docker >= 20.10
- Docker Compose >= 2.0
- 4GB RAM trở lên
- 10GB disk space trống

### 2. Cấu hình Environment

```bash
# Copy file environment mẫu
cp env.example .env

# Chỉnh sửa file .env với thông tin của bạn
nano .env
```

**Các biến quan trọng cần thay đổi:**
```env
# Database password (thay đổi cho bảo mật)
DB_PASSWORD=your_secure_password_here

# JWT Secret (tạo key mạnh)
JWT_SECRET=your_super_secure_jwt_secret_key_here

# GROQ API Key (lấy từ https://console.groq.com/)
GROQ_API_KEY=your_groq_api_key_here
```

### 3. Build và chạy

```bash
# Build tất cả services
docker-compose build

# Chạy tất cả services
docker-compose up -d

# Xem logs
docker-compose logs -f

# Kiểm tra trạng thái
docker-compose ps
```

### 4. Truy cập ứng dụng

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:3001
- **Database:** localhost:3306

### 5. Tài khoản mặc định

**Admin:**
- Email: `admin@system.com`
- Password: `admin123`

## 🔧 Quản lý Docker

### Các lệnh hữu ích

```bash
# Dừng tất cả services
docker-compose down

# Dừng và xóa volumes (CẢNH BÁO: Xóa dữ liệu)
docker-compose down -v

# Rebuild một service cụ thể
docker-compose build backend

# Xem logs của service cụ thể
docker-compose logs backend

# Vào container để debug
docker-compose exec backend sh
docker-compose exec mysql mysql -u thi_user -p thi_trac_nghiem

# Restart một service
docker-compose restart backend
```

### Backup và Restore Database

```bash
# Backup database
docker-compose exec mysql mysqldump -u thi_user -p thi_trac_nghiem > backup.sql

# Restore database
docker-compose exec -T mysql mysql -u thi_user -p thi_trac_nghiem < backup.sql
```

## 📁 Cấu trúc Docker

```
/
├── docker-compose.yml          # Main Docker Compose file
├── .dockerignore              # Global Docker ignore
├── env.example                # Environment variables template
├── DOCKER_SETUP.md           # This file
├── backend/
│   ├── Dockerfile            # Backend Docker image
│   ├── .dockerignore         # Backend Docker ignore
│   └── ...
├── frontend/
│   ├── Dockerfile            # Frontend Docker image
│   ├── nginx.conf            # Nginx configuration
│   ├── .dockerignore         # Frontend Docker ignore
│   └── ...
└── database/
    └── complete_schema.sql   # Database initialization
```

## 🌐 Network và Ports

- **Frontend (Nginx):** Port 3000
- **Backend (Node.js):** Port 3001  
- **Database (MySQL):** Port 3306
- **Internal Network:** `thi_network`

## 💾 Volumes và Persistence

- **mysql_data:** Database data persistence
- **backend_uploads:** File uploads từ backend

## 🔒 Bảo mật

### Production Checklist

- [ ] Thay đổi tất cả passwords mặc định
- [ ] Sử dụng JWT secret mạnh
- [ ] Cấu hình firewall cho ports
- [ ] Backup database thường xuyên
- [ ] Monitor logs và performance
- [ ] Cập nhật Docker images định kỳ

### Environment Variables Security

```bash
# Tạo JWT secret mạnh
openssl rand -base64 32

# Tạo database password mạnh
openssl rand -base64 16
```

## 🐛 Troubleshooting

### Lỗi thường gặp

**1. Port đã được sử dụng:**
```bash
# Kiểm tra port đang sử dụng
netstat -tulpn | grep :3000
netstat -tulpn | grep :3001
netstat -tulpn | grep :3306

# Thay đổi port trong docker-compose.yml nếu cần
```

**2. Database connection failed:**
```bash
# Kiểm tra MySQL container
docker-compose logs mysql

# Test connection
docker-compose exec backend node -e "require('./config/database')"
```

**3. Frontend không load:**
```bash
# Kiểm tra build
docker-compose logs frontend

# Rebuild frontend
docker-compose build frontend
```

**4. Memory issues:**
```bash
# Kiểm tra resource usage
docker stats

# Tăng memory limit trong docker-compose.yml
```

### Health Checks

```bash
# Kiểm tra health của tất cả services
docker-compose ps

# Kiểm tra health của service cụ thể
docker inspect thi_trac_nghiem_backend | grep Health
```

## 📊 Monitoring

### Logs

```bash
# Tất cả logs
docker-compose logs

# Logs theo service
docker-compose logs backend
docker-compose logs frontend
docker-compose logs mysql

# Follow logs realtime
docker-compose logs -f backend
```

### Performance

```bash
# Resource usage
docker stats

# Container info
docker-compose exec backend top
docker-compose exec mysql mysqladmin processlist
```

## 🔄 Updates và Maintenance

### Update Application

```bash
# Pull latest code
git pull

# Rebuild và restart
docker-compose down
docker-compose build
docker-compose up -d
```

### Database Migrations

```bash
# Backup trước khi migrate
docker-compose exec mysql mysqldump -u thi_user -p thi_trac_nghiem > backup_$(date +%Y%m%d).sql

# Apply migrations
docker-compose exec mysql mysql -u thi_user -p thi_trac_nghiem < new_migration.sql
```

## 📞 Support

Nếu gặp vấn đề:
1. Kiểm tra logs: `docker-compose logs`
2. Kiểm tra resource: `docker stats`
3. Restart services: `docker-compose restart`
4. Rebuild nếu cần: `docker-compose build --no-cache`
