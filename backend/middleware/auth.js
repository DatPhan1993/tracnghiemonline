const jwt = require('jsonwebtoken');

// Middleware xác thực token
const xacThucToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'Không có token, truy cập bị từ chối' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.nguoiDung = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token không hợp lệ' });
  }
};

// Middleware kiểm tra role giáo viên
const kiemTraGiaoVien = (req, res, next) => {
  if (req.nguoiDung.role !== 'teacher') {
    return res.status(403).json({ message: 'Chỉ giáo viên mới có quyền truy cập' });
  }
  next();
};

// Middleware kiểm tra role học sinh
const kiemTraHocSinh = (req, res, next) => {
  if (req.nguoiDung.role !== 'student') {
    return res.status(403).json({ message: 'Chỉ học sinh mới có quyền truy cập' });
  }
  next();
};

// Middleware kiểm tra role admin
const kiemTraAdmin = (req, res, next) => {
  if (req.nguoiDung.role !== 'admin') {
    return res.status(403).json({ message: 'Chỉ admin mới có quyền truy cập' });
  }
  next();
};

module.exports = { xacThucToken, kiemTraGiaoVien, kiemTraHocSinh, kiemTraAdmin };

