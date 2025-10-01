import React, { useState, useEffect } from 'react';

function QuanLyNguoiDung() {
  const [nguoiDung, setNguoiDung] = useState([]);
  const [dangTai, setDangTai] = useState(true);
  const [hienThiForm, setHienThiForm] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'student'
  });
  const [dangLuu, setDangLuu] = useState(false);
  const [loi, setLoi] = useState('');
  const [thanhCong, setThanhCong] = useState('');
  const [timKiem, setTimKiem] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [trangHienTai, setTrangHienTai] = useState(1);
  const [phanTrang, setPhanTrang] = useState({});

  useEffect(() => {
    taiNguoiDung();
  }, [timKiem, roleFilter, trangHienTai]);

  const taiNguoiDung = async () => {
    try {
      setDangTai(true);
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({
        page: trangHienTai,
        limit: 10,
        ...(timKiem && { search: timKiem }),
        ...(roleFilter && { role: roleFilter })
      });

      const response = await fetch(`http://localhost:3001/api/admin/users?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Không thể tải danh sách người dùng');
      }

      const result = await response.json();
      setNguoiDung(result.users);
      setPhanTrang(result.pagination);
    } catch (error) {
      console.error('Lỗi tải người dùng:', error);
      setLoi('Không thể tải danh sách người dùng');
    } finally {
      setDangTai(false);
    }
  };

  const xuLyThemMoi = () => {
    setFormData({
      username: '',
      email: '',
      password: '',
      role: 'student'
    });
    setHienThiForm(true);
    setLoi('');
    setThanhCong('');
  };

  const xuLyThayDoiInput = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const xuLyLuu = async () => {
    try {
      if (!formData.username || !formData.email || !formData.password || !formData.role) {
        setLoi('Vui lòng điền đầy đủ thông tin');
        return;
      }

      setDangLuu(true);
      setLoi('');
      
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Không thể tạo tài khoản');
      }

      setThanhCong('Tạo tài khoản thành công!');
      setHienThiForm(false);
      taiNguoiDung();
      
      // Reset form
      setFormData({
        username: '',
        email: '',
        password: '',
        role: 'student'
      });
    } catch (error) {
      setLoi(error.message);
    } finally {
      setDangLuu(false);
    }
  };

  const xuLyXoa = async (id, username) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa tài khoản "${username}"?`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3001/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Không thể xóa tài khoản');
      }

      setThanhCong('Xóa tài khoản thành công!');
      taiNguoiDung();
    } catch (error) {
      setLoi(error.message);
    }
  };

  const dinhDangNgay = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  const layMauRole = (role) => {
    const colors = {
      'admin': 'role-admin',
      'teacher': 'role-teacher',
      'student': 'role-student'
    };
    return colors[role] || 'role-student';
  };

  const layTenRole = (role) => {
    const names = {
      'admin': 'Admin',
      'teacher': 'Giáo viên',
      'student': 'Học sinh'
    };
    return names[role] || role;
  };

  const xuLyChuyenTrang = (trang) => {
    setTrangHienTai(trang);
  };

  return (
    <div>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px'}}>
        <h2>👥 Quản lý người dùng</h2>
        <button className="btn btn-primary" onClick={xuLyThemMoi}>
          ➕ Thêm người dùng
        </button>
      </div>

      {loi && <div className="alert alert-error">{loi}</div>}
      {thanhCong && <div className="alert alert-success">{thanhCong}</div>}

      {/* Bộ lọc */}
      <div style={{
        background: '#f7fafc',
        padding: '20px',
        borderRadius: '15px',
        marginBottom: '20px',
        border: '2px solid #e2e8f0'
      }}>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'end'}}>
          <div className="form-group">
            <label>Tìm kiếm:</label>
            <input
              type="text"
              className="form-control"
              placeholder="Tìm theo username hoặc email..."
              value={timKiem}
              onChange={(e) => setTimKiem(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Lọc theo role:</label>
            <select
              className="form-control"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="admin">Admin</option>
              <option value="teacher">Giáo viên</option>
              <option value="student">Học sinh</option>
            </select>
          </div>
        </div>
      </div>

      {dangTai ? (
        <div className="loading">Đang tải danh sách người dùng...</div>
      ) : (
        <>
          {/* Danh sách người dùng */}
          <div className="user-grid">
            {nguoiDung.map((user) => (
              <div key={user.id} className="user-card">
                <div className="user-header">
                  <div className="user-name">{user.username}</div>
                  <div className={`user-role ${layMauRole(user.role)}`}>
                    {layTenRole(user.role)}
                  </div>
                </div>
                <div className="user-info">
                  <div className="user-info-item">
                    <span className="user-info-label">Email:</span>
                    <span className="user-info-value">{user.email}</span>
                  </div>
                  <div className="user-info-item">
                    <span className="user-info-label">Số bài thi:</span>
                    <span className="user-info-value">{user.soBaiThi}</span>
                  </div>
                  <div className="user-info-item">
                    <span className="user-info-label">Ngày tạo:</span>
                    <span className="user-info-value">{dinhDangNgay(user.createdAt)}</span>
                  </div>
                </div>
                <div className="user-actions">
                  <button 
                    className="btn btn-danger btn-sm"
                    onClick={() => xuLyXoa(user.id, user.username)}
                  >
                    🗑️ Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Phân trang */}
          {phanTrang.totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn"
                onClick={() => xuLyChuyenTrang(trangHienTai - 1)}
                disabled={trangHienTai === 1}
              >
                « Trước
              </button>
              
              {Array.from({ length: phanTrang.totalPages }, (_, i) => i + 1).map(trang => (
                <button
                  key={trang}
                  className={`pagination-btn ${trang === trangHienTai ? 'active' : ''}`}
                  onClick={() => xuLyChuyenTrang(trang)}
                >
                  {trang}
                </button>
              ))}
              
              <button
                className="pagination-btn"
                onClick={() => xuLyChuyenTrang(trangHienTai + 1)}
                disabled={trangHienTai === phanTrang.totalPages}
              >
                Sau »
              </button>
            </div>
          )}

          {nguoiDung.length === 0 && (
            <div style={{textAlign: 'center', padding: '40px', color: '#718096'}}>
              <h3>📭 Không có người dùng nào</h3>
              <p>Thử thay đổi bộ lọc hoặc tạo người dùng mới</p>
            </div>
          )}
        </>
      )}

      {/* Modal thêm người dùng */}
      {hienThiForm && (
        <div className="modal-overlay" onClick={() => setHienThiForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Thêm người dùng mới</h3>
              <button className="modal-close" onClick={() => setHienThiForm(false)}>
                ×
              </button>
            </div>
            
            <div className="form-group">
              <label>Username:</label>
              <input
                type="text"
                name="username"
                className="form-control"
                value={formData.username}
                onChange={xuLyThayDoiInput}
                placeholder="Nhập username..."
              />
            </div>
            
            <div className="form-group">
              <label>Email:</label>
              <input
                type="email"
                name="email"
                className="form-control"
                value={formData.email}
                onChange={xuLyThayDoiInput}
                placeholder="Nhập email..."
              />
            </div>
            
            <div className="form-group">
              <label>Mật khẩu:</label>
              <input
                type="password"
                name="password"
                className="form-control"
                value={formData.password}
                onChange={xuLyThayDoiInput}
                placeholder="Nhập mật khẩu..."
              />
            </div>
            
            <div className="form-group">
              <label>Role:</label>
              <select
                name="role"
                className="form-control"
                value={formData.role}
                onChange={xuLyThayDoiInput}
              >
                <option value="student">Học sinh</option>
                <option value="teacher">Giáo viên</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            
            <div className="modal-footer">
              <button 
                className="btn btn-secondary"
                onClick={() => setHienThiForm(false)}
              >
                Hủy
              </button>
              <button 
                className="btn btn-primary"
                onClick={xuLyLuu}
                disabled={dangLuu}
              >
                {dangLuu ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuanLyNguoiDung;
