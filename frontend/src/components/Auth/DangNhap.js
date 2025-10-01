import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { dangNhapAPI } from '../../utils/api';
import { luuToken, luuThongTinNguoiDung } from '../../utils/auth';
import './Auth.css';

function DangNhap() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loi, setLoi] = useState('');
  const [dangXuLy, setDangXuLy] = useState(false);

  const xuLyThayDoiInput = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const xuLyDangNhap = async (e) => {
    e.preventDefault();
    setLoi('');
    setDangXuLy(true);

    try {
      const response = await dangNhapAPI(formData);
      const { token, nguoiDung } = response.data;

      luuToken(token);
      luuThongTinNguoiDung(nguoiDung);

      // Chuyển hướng dựa vào role
      if (nguoiDung.role === 'student') {
        navigate('/hocsinh/dashboard');
      } else if (nguoiDung.role === 'teacher') {
        navigate('/giaovien/dashboard');
      }
    } catch (error) {
      setLoi(error.response?.data?.message || 'Đã xảy ra lỗi khi đăng nhập');
    } finally {
      setDangXuLy(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Đăng Nhập</h1>
        <p className="auth-subtitle">Hệ thống thi trắc nghiệm trực tuyến</p>

        {loi && <div className="alert alert-error">{loi}</div>}

        <form onSubmit={xuLyDangNhap}>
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
              placeholder="Nhập mật khẩu"
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block"
            disabled={dangXuLy}
          >
            {dangXuLy ? 'Đang xử lý...' : 'Đăng Nhập'}
          </button>
        </form>

        <p className="auth-footer">
          Chưa có tài khoản? <Link to="/dangky">Đăng ký ngay</Link>
        </p>
      </div>
    </div>
  );
}

export default DangNhap;

