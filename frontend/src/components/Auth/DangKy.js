import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { dangKyAPI } from '../../utils/api';
import './Auth.css';

function DangKy() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    xacNhanMatKhau: '',
    role: 'student'
  });
  const [loi, setLoi] = useState('');
  const [thanhCong, setThanhCong] = useState('');
  const [dangXuLy, setDangXuLy] = useState(false);

  const xuLyThayDoiInput = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const xuLyDangKy = async (e) => {
    e.preventDefault();
    setLoi('');
    setThanhCong('');

    // Kiểm tra mật khẩu khớp
    if (formData.password !== formData.xacNhanMatKhau) {
      setLoi('Mật khẩu xác nhận không khớp');
      return;
    }

    setDangXuLy(true);

    try {
      await dangKyAPI({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        role: formData.role
      });

      setThanhCong('Đăng ký thành công! Chuyển đến trang đăng nhập...');
      setTimeout(() => {
        navigate('/dangnhap');
      }, 2000);
    } catch (error) {
      setLoi(error.response?.data?.message || 'Đã xảy ra lỗi khi đăng ký');
    } finally {
      setDangXuLy(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Đăng Ký</h1>
        <p className="auth-subtitle">Tạo tài khoản mới</p>

        {loi && <div className="alert alert-error">{loi}</div>}
        {thanhCong && <div className="alert alert-success">{thanhCong}</div>}

        <form onSubmit={xuLyDangKy}>
          <div className="form-group">
            <label>Tên đăng nhập</label>
            <input
              type="text"
              name="username"
              className="form-control"
              value={formData.username}
              onChange={xuLyThayDoiInput}
              required
              placeholder="Nhập tên đăng nhập"
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              className="form-control"
              value={formData.email}
              onChange={xuLyThayDoiInput}
              required
              placeholder="Nhập email của bạn"
            />
          </div>

          <div className="form-group">
            <label>Mật khẩu</label>
            <input
              type="password"
              name="password"
              className="form-control"
              value={formData.password}
              onChange={xuLyThayDoiInput}
              required
              minLength="6"
              placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
            />
          </div>

          <div className="form-group">
            <label>Xác nhận mật khẩu</label>
            <input
              type="password"
              name="xacNhanMatKhau"
              className="form-control"
              value={formData.xacNhanMatKhau}
              onChange={xuLyThayDoiInput}
              required
              placeholder="Nhập lại mật khẩu"
            />
          </div>

          <div className="form-group">
            <label>Loại tài khoản</label>
            <select
              name="role"
              className="form-control"
              value={formData.role}
              onChange={xuLyThayDoiInput}
            >
              <option value="student">Học sinh</option>
              <option value="teacher">Giáo viên</option>
            </select>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block"
            disabled={dangXuLy}
          >
            {dangXuLy ? 'Đang xử lý...' : 'Đăng Ký'}
          </button>
        </form>

        <p className="auth-footer">
          Đã có tài khoản? <Link to="/dangnhap">Đăng nhập ngay</Link>
        </p>
      </div>
    </div>
  );
}

export default DangKy;

