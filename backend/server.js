const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files cho hình ảnh
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Import routes
const authRoutes = require('./routes/auth');
const hocSinhRoutes = require('./routes/hocsinh');
const giaoVienRoutes = require('./routes/giaovien');
const adminRoutes = require('./routes/admin');

// Sử dụng routes
app.use('/api/auth', authRoutes);
app.use('/api/hocsinh', hocSinhRoutes);
app.use('/api/giaovien', giaoVienRoutes);
app.use('/api/admin', adminRoutes);

// Route mặc định
app.get('/', (req, res) => {
  res.json({ 
    message: 'API Website Thi Trắc Nghiệm Trực Tuyến',
    version: '1.0.0'
  });
});

// Xử lý lỗi 404
app.use((req, res) => {
  res.status(404).json({ message: 'Route không tồn tại' });
});

// Khởi động server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server đang chạy tại http://localhost:${PORT}`);
});

