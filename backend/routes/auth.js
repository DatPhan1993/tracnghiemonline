const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/database');

// Đăng ký
router.post('/dangky', async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    // Kiểm tra dữ liệu đầu vào
    if (!username || !email || !password || !role) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
    }

    if (role !== 'student' && role !== 'teacher') {
      return res.status(400).json({ message: 'Role không hợp lệ' });
    }

    // Kiểm tra email đã tồn tại
    const [nguoiDungTonTai] = await db.query('SELECT * FROM Users WHERE email = ?', [email]);
    if (nguoiDungTonTai.length > 0) {
      return res.status(400).json({ message: 'Email đã được đăng ký' });
    }

    // Mã hóa mật khẩu
    const matKhauMaHoa = await bcrypt.hash(password, 10);

    // Thêm người dùng mới
    const [result] = await db.query(
      'INSERT INTO Users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, email, matKhauMaHoa, role]
    );

    res.status(201).json({ 
      message: 'Đăng ký thành công',
      userId: result.insertId
    });

  } catch (error) {
    console.error('Lỗi đăng ký:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Đăng nhập
router.post('/dangnhap', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Kiểm tra dữ liệu đầu vào
    if (!email || !password) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
    }

    // Tìm người dùng theo email
    const [nguoiDung] = await db.query('SELECT * FROM Users WHERE email = ?', [email]);
    if (nguoiDung.length === 0) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
    }

    const user = nguoiDung[0];

    // Kiểm tra mật khẩu
    const matKhauDung = await bcrypt.compare(password, user.password);
    if (!matKhauDung) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
    }

    // Tạo JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Đăng nhập thành công',
      token,
      nguoiDung: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Lỗi đăng nhập:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;

