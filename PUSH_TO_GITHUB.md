# 🚀 Hướng dẫn Push Project lên GitHub

## ❌ Lỗi hiện tại
```
remote: Permission to datphan1893/Tracnghiemonline.git denied to DatPhan1993.
fatal: unable to access 'https://github.com/datphan1893/Tracnghiemonline.git/': The requested URL returned error: 403
```

## 🔧 Các cách khắc phục:

### Cách 1: Sử dụng GitHub CLI (Khuyến nghị)
```bash
# Cài đặt GitHub CLI
brew install gh  # macOS
# hoặc
curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
sudo apt update
sudo apt install gh  # Ubuntu/Debian

# Đăng nhập GitHub
gh auth login

# Push code
git push -u origin main
```

### Cách 2: Sử dụng Personal Access Token
```bash
# Tạo Personal Access Token tại: https://github.com/settings/tokens
# Cấp quyền: repo, workflow

# Push với token
git remote set-url origin https://ghp_YOUR_TOKEN@github.com/datphan1893/Tracnghiemonline.git
git push -u origin main
```

### Cách 3: Sử dụng SSH Key
```bash
# Tạo SSH key
ssh-keygen -t ed25519 -C "your_email@example.com"

# Thêm SSH key vào GitHub
# Copy public key
cat ~/.ssh/id_ed25519.pub

# Thêm vào GitHub: Settings > SSH and GPG keys

# Đổi remote URL
git remote set-url origin git@github.com:datphan1893/Tracnghiemonline.git
git push -u origin main
```

### Cách 4: Push thủ công
```bash
# Tạo repository mới trên GitHub nếu chưa có
# Sau đó push:
git push -u origin main
```

## 📋 Checklist trước khi push:

- [ ] Đã tạo repository trên GitHub
- [ ] Đã đăng nhập GitHub CLI hoặc có token/SSH key
- [ ] Repository có quyền write
- [ ] Không có conflicts

## 🎯 Commands đã chạy:

```bash
# Đã khởi tạo git repository
git init

# Đã thêm remote origin
git remote add origin https://github.com/datphan1893/Tracnghiemonline.git

# Đã commit code
git commit -m "Initial commit: Complete Docker setup..."

# Đã đổi branch thành main
git branch -M main

# Cần push (sau khi fix authentication)
git push -u origin main
```

## 🔐 GitHub Authentication Methods:

### 1. GitHub CLI (Easiest)
```bash
gh auth login
# Chọn: GitHub.com > HTTPS > Yes > Login with web browser
```

### 2. Personal Access Token
1. Vào: https://github.com/settings/tokens
2. Generate new token (classic)
3. Chọn scopes: repo, workflow
4. Copy token và sử dụng

### 3. SSH Key
1. Tạo SSH key pair
2. Thêm public key vào GitHub
3. Đổi remote URL sang SSH

## 🚀 Sau khi push thành công:

Repository sẽ có:
- ✅ Complete Docker setup
- ✅ Full-stack application
- ✅ Documentation
- ✅ Setup scripts
- ✅ Production & Development modes

## 📖 Hướng dẫn sử dụng sau khi push:

```bash
# Clone repository
git clone https://github.com/datphan1893/Tracnghiemonline.git
cd Tracnghiemonline

# Khởi động với Docker
./start.sh

# Hoặc development mode
./start-dev.sh
```

## 🔧 Troubleshooting:

### Nếu vẫn gặp lỗi 403:
1. Kiểm tra username/email trong git config
2. Đảm bảo có quyền write trên repository
3. Thử tạo repository mới với tên khác
4. Sử dụng GitHub CLI thay vì HTTPS

### Nếu gặp lỗi authentication:
```bash
# Clear credentials
git config --global --unset credential.helper
git config --global --unset user.name
git config --global --unset user.email

# Set lại
git config --global user.name "datphan1893"
git config --global user.email "your_email@example.com"
```

---

**Hãy chọn một trong các cách trên để push code lên GitHub!** 🚀
