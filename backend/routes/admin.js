const express = require('express');
const router = express.Router();
const { xacThucToken, kiemTraAdmin } = require('../middleware/auth');
const { db } = require('../config/database');
const bcrypt = require('bcryptjs');

// ===== QUẢN LÝ NGƯỜI DÙNG =====

// Lấy danh sách tất cả người dùng
router.get('/users', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    const { role, search, page = 1, limit = 10 } = req.query;
    
    let query = `
      SELECT id, username, email, role, createdAt, 
             (SELECT COUNT(*) FROM Results WHERE userId = Users.id) as soBaiThi
      FROM Users 
      WHERE 1=1
    `;
    const params = [];
    
    if (role) {
      query += ' AND role = ?';
      params.push(role);
    }
    
    if (search) {
      query += ' AND (username LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    
    // Đếm tổng số
    const countQuery = query.replace(/SELECT.*FROM/, 'SELECT COUNT(*) as total FROM');
    const [countResult] = await db.query(countQuery, params);
    const total = countResult[0].total;
    
    // Phân trang
    const offset = (page - 1) * limit;
    query += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);
    
    const [users] = await db.query(query, params);
    
    res.json({
      users,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Lỗi lấy danh sách người dùng:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Tạo tài khoản mới
router.post('/users', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    const { username, email, password, role } = req.body;
    
    if (!username || !email || !password || !role) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
    }
    
    if (!['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role không hợp lệ' });
    }
    
    // Kiểm tra username hoặc email đã tồn tại
    const [existing] = await db.query(
      'SELECT id FROM Users WHERE username = ? OR email = ?',
      [username, email]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Username hoặc email đã tồn tại' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Tạo tài khoản
    const [result] = await db.query(
      'INSERT INTO Users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, email, hashedPassword, role]
    );
    
    res.status(201).json({
      message: 'Tạo tài khoản thành công',
      userId: result.insertId
    });
  } catch (error) {
    console.error('Lỗi tạo tài khoản:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật tài khoản
router.put('/users/:id', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, password, role } = req.body;
    
    if (!username || !email || !role) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin bắt buộc' });
    }
    
    if (!['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role không hợp lệ' });
    }
    
    // Kiểm tra tài khoản có tồn tại không
    const [user] = await db.query('SELECT id FROM Users WHERE id = ?', [id]);
    if (user.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản' });
    }
    
    // Kiểm tra username hoặc email đã tồn tại (trừ tài khoản hiện tại)
    const [existing] = await db.query(
      'SELECT id FROM Users WHERE (username = ? OR email = ?) AND id != ?',
      [username, email, id]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Username hoặc email đã tồn tại' });
    }
    
    let updateQuery = 'UPDATE Users SET username = ?, email = ?, role = ?';
    const params = [username, email, role];
    
    // Nếu có password mới
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateQuery += ', password = ?';
      params.push(hashedPassword);
    }
    
    updateQuery += ' WHERE id = ?';
    params.push(id);
    
    await db.query(updateQuery, params);
    
    res.json({ message: 'Cập nhật tài khoản thành công' });
  } catch (error) {
    console.error('Lỗi cập nhật tài khoản:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa tài khoản
router.delete('/users/:id', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Không cho phép xóa chính mình
    if (parseInt(id) === req.nguoiDung.id) {
      return res.status(400).json({ message: 'Không thể xóa tài khoản của chính mình' });
    }
    
    // Kiểm tra tài khoản có tồn tại không
    const [user] = await db.query('SELECT id, role FROM Users WHERE id = ?', [id]);
    if (user.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản' });
    }
    
    // Xóa tài khoản (cascade sẽ xóa các bản ghi liên quan)
    await db.query('DELETE FROM Users WHERE id = ?', [id]);
    
    res.json({ message: 'Xóa tài khoản thành công' });
  } catch (error) {
    console.error('Lỗi xóa tài khoản:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// ===== QUẢN LÝ MÔN HỌC =====

// Lấy danh sách môn học
router.get('/subjects', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    const [subjects] = await db.query(`
      SELECT s.*, 
             (SELECT COUNT(*) FROM Questions WHERE subjectId = s.id) as soCauHoi,
             (SELECT COUNT(*) FROM Exams WHERE subjectId = s.id) as soDeThi
      FROM Subjects s 
      ORDER BY s.name
    `);
    
    res.json({ subjects });
  } catch (error) {
    console.error('Lỗi lấy danh sách môn học:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Tạo môn học mới
router.post('/subjects', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Tên môn học không được để trống' });
    }
    
    // Kiểm tra môn học đã tồn tại
    const [existing] = await db.query('SELECT id FROM Subjects WHERE name = ?', [name]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Môn học đã tồn tại' });
    }
    
    const [result] = await db.query(
      'INSERT INTO Subjects (name, description) VALUES (?, ?)',
      [name, description || null]
    );
    
    res.status(201).json({
      message: 'Tạo môn học thành công',
      subjectId: result.insertId
    });
  } catch (error) {
    console.error('Lỗi tạo môn học:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật môn học
router.put('/subjects/:id', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Tên môn học không được để trống' });
    }
    
    // Kiểm tra môn học có tồn tại không
    const [subject] = await db.query('SELECT id FROM Subjects WHERE id = ?', [id]);
    if (subject.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy môn học' });
    }
    
    // Kiểm tra tên môn học đã tồn tại (trừ môn học hiện tại)
    const [existing] = await db.query(
      'SELECT id FROM Subjects WHERE name = ? AND id != ?',
      [name, id]
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Tên môn học đã tồn tại' });
    }
    
    await db.query(
      'UPDATE Subjects SET name = ?, description = ? WHERE id = ?',
      [name, description || null, id]
    );
    
    res.json({ message: 'Cập nhật môn học thành công' });
  } catch (error) {
    console.error('Lỗi cập nhật môn học:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa môn học
router.delete('/subjects/:id', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Kiểm tra môn học có tồn tại không
    const [subject] = await db.query('SELECT id FROM Subjects WHERE id = ?', [id]);
    if (subject.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy môn học' });
    }
    
    // Kiểm tra môn học có đang được sử dụng không
    const [questions] = await db.query('SELECT id FROM Questions WHERE subjectId = ? LIMIT 1', [id]);
    const [exams] = await db.query('SELECT id FROM Exams WHERE subjectId = ? LIMIT 1', [id]);
    
    if (questions.length > 0 || exams.length > 0) {
      return res.status(400).json({ 
        message: 'Không thể xóa môn học đang được sử dụng trong câu hỏi hoặc đề thi' 
      });
    }
    
    await db.query('DELETE FROM Subjects WHERE id = ?', [id]);
    
    res.json({ message: 'Xóa môn học thành công' });
  } catch (error) {
    console.error('Lỗi xóa môn học:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// ===== CẤU HÌNH HỆ THỐNG =====

// Tạo bảng cấu hình hệ thống nếu chưa có
const initSystemConfig = async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS SystemConfig (
        id INT AUTO_INCREMENT PRIMARY KEY,
        configKey VARCHAR(100) UNIQUE NOT NULL,
        configValue TEXT,
        description TEXT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Thêm các cấu hình mặc định
    const defaultConfigs = [
      { key: 'default_exam_time', value: '45', description: 'Thời gian thi mặc định (phút)' },
      { key: 'max_questions_per_exam', value: '50', description: 'Số câu hỏi tối đa mỗi đề thi' },
      { key: 'max_upload_size', value: '10485760', description: 'Dung lượng upload tối đa (bytes) - 10MB' },
      { key: 'max_ai_questions', value: '20', description: 'Số câu hỏi tối đa tạo bằng AI mỗi lần' },
      { key: 'passing_score', value: '5', description: 'Điểm đậu mặc định' },
      { key: 'max_exam_codes', value: '10', description: 'Số mã đề tối đa khi xáo trộn' }
    ];
    
    for (const config of defaultConfigs) {
      await db.query(`
        INSERT IGNORE INTO SystemConfig (configKey, configValue, description) 
        VALUES (?, ?, ?)
      `, [config.key, config.value, config.description]);
    }
  } catch (error) {
    console.error('Lỗi khởi tạo cấu hình hệ thống:', error);
  }
};

// Lấy cấu hình hệ thống
router.get('/config', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    await initSystemConfig();
    
    const [configs] = await db.query(`
      SELECT configKey, configValue, description 
      FROM SystemConfig 
      ORDER BY configKey
    `);
    
    const configObject = {};
    configs.forEach(config => {
      configObject[config.configKey] = {
        value: config.configValue,
        description: config.description
      };
    });
    
    res.json({ configs: configObject });
  } catch (error) {
    console.error('Lỗi lấy cấu hình hệ thống:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật cấu hình hệ thống
router.put('/config', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    const { configs } = req.body;
    
    if (!configs || typeof configs !== 'object') {
      return res.status(400).json({ message: 'Dữ liệu cấu hình không hợp lệ' });
    }
    
    await initSystemConfig();
    
    for (const [key, value] of Object.entries(configs)) {
      await db.query(`
        UPDATE SystemConfig 
        SET configValue = ?, updatedAt = CURRENT_TIMESTAMP 
        WHERE configKey = ?
      `, [value.toString(), key]);
    }
    
    res.json({ message: 'Cập nhật cấu hình thành công' });
  } catch (error) {
    console.error('Lỗi cập nhật cấu hình:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// ===== THỐNG KÊ TỔNG QUAN =====

// Thống kê tổng quan hệ thống
router.get('/stats', xacThucToken, kiemTraAdmin, async (req, res) => {
  try {
    // Thống kê người dùng
    const [userStats] = await db.query(`
      SELECT 
        role,
        COUNT(*) as soLuong
      FROM Users 
      GROUP BY role
    `);
    
    // Thống kê môn học và câu hỏi
    const [subjectStats] = await db.query(`
      SELECT 
        COUNT(DISTINCT s.id) as tongSoMonHoc,
        COUNT(DISTINCT q.id) as tongSoCauHoi,
        COUNT(DISTINCT e.id) as tongSoDeThi
      FROM Subjects s
      LEFT JOIN Questions q ON s.id = q.subjectId
      LEFT JOIN Exams e ON s.id = e.subjectId
    `);
    
    // Thống kê bài thi
    const [examStats] = await db.query(`
      SELECT 
        COUNT(*) as tongSoBaiThi,
        COUNT(DISTINCT userId) as soHocSinhThi,
        ROUND(AVG(score), 2) as diemTrungBinh,
        COUNT(CASE WHEN score >= 5 THEN 1 END) as soBaiDau
      FROM Results
    `);
    
    // Thống kê bài tập được giao
    const [assignmentStats] = await db.query(`
      SELECT 
        COUNT(*) as tongSoBaiTap,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as daHoanThanh,
        COUNT(CASE WHEN status = 'expired' THEN 1 END) as daHetHan,
        COUNT(CASE WHEN status IN ('assigned', 'in_progress') THEN 1 END) as dangLam
      FROM Assignments
    `);
    
    res.json({
      userStats,
      subjectStats: subjectStats[0],
      examStats: examStats[0],
      assignmentStats: assignmentStats[0]
    });
  } catch (error) {
    console.error('Lỗi lấy thống kê:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;
