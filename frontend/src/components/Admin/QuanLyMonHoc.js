import React, { useState, useEffect } from 'react';

function QuanLyMonHoc() {
  const [monHoc, setMonHoc] = useState([]);
  const [dangTai, setDangTai] = useState(true);
  const [hienThiForm, setHienThiForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [dangLuu, setDangLuu] = useState(false);
  const [loi, setLoi] = useState('');
  const [thanhCong, setThanhCong] = useState('');

  useEffect(() => {
    taiMonHoc();
  }, []);

  const taiMonHoc = async () => {
    try {
      setDangTai(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/admin/subjects', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Không thể tải danh sách môn học');
      }

      const result = await response.json();
      setMonHoc(result.subjects);
    } catch (error) {
      console.error('Lỗi tải môn học:', error);
      setLoi('Không thể tải danh sách môn học');
    } finally {
      setDangTai(false);
    }
  };

  const xuLyThemMoi = () => {
    setFormData({
      name: '',
      description: ''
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
      if (!formData.name.trim()) {
        setLoi('Tên môn học không được để trống');
        return;
      }

      setDangLuu(true);
      setLoi('');
      
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/admin/subjects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Không thể tạo môn học');
      }

      setThanhCong('Tạo môn học thành công!');
      setHienThiForm(false);
      taiMonHoc();
      
      // Reset form
      setFormData({
        name: '',
        description: ''
      });
    } catch (error) {
      setLoi(error.message);
    } finally {
      setDangLuu(false);
    }
  };

  const xuLyXoa = async (id, name) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa môn học "${name}"?`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3001/api/admin/subjects/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Không thể xóa môn học');
      }

      setThanhCong('Xóa môn học thành công!');
      taiMonHoc();
    } catch (error) {
      setLoi(error.message);
    }
  };

  const dinhDangNgay = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  return (
    <div>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px'}}>
        <h2>📚 Quản lý môn học</h2>
        <button className="btn btn-primary" onClick={xuLyThemMoi}>
          ➕ Thêm môn học
        </button>
      </div>

      {loi && <div className="alert alert-error">{loi}</div>}
      {thanhCong && <div className="alert alert-success">{thanhCong}</div>}

      {dangTai ? (
        <div className="loading">Đang tải danh sách môn học...</div>
      ) : (
        <>
          {/* Danh sách môn học */}
          <div className="subject-grid">
            {monHoc.map((subject) => (
              <div key={subject.id} className="subject-card">
                <div className="subject-header">
                  <div className="subject-name">{subject.name}</div>
                </div>
                
                {subject.description && (
                  <div className="subject-description">
                    {subject.description}
                  </div>
                )}
                
                <div className="subject-stats">
                  <div className="subject-stat">
                    <div className="subject-stat-value">{subject.soCauHoi || 0}</div>
                    <div className="subject-stat-label">Câu hỏi</div>
                  </div>
                  <div className="subject-stat">
                    <div className="subject-stat-value">{subject.soDeThi || 0}</div>
                    <div className="subject-stat-label">Đề thi</div>
                  </div>
                </div>
                
                <div style={{marginTop: '15px', paddingTop: '15px', borderTop: '2px solid #e2e8f0'}}>
                  <div style={{fontSize: '0.9rem', color: '#718096', marginBottom: '10px'}}>
                    Tạo ngày: {dinhDangNgay(subject.createdAt)}
                  </div>
                  <div className="user-actions">
                    <button 
                      className="btn btn-danger btn-sm"
                      onClick={() => xuLyXoa(subject.id, subject.name)}
                    >
                      🗑️ Xóa
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {monHoc.length === 0 && (
            <div style={{textAlign: 'center', padding: '40px', color: '#718096'}}>
              <h3>📚 Chưa có môn học nào</h3>
              <p>Hãy thêm môn học đầu tiên để bắt đầu</p>
            </div>
          )}
        </>
      )}

      {/* Modal thêm môn học */}
      {hienThiForm && (
        <div className="modal-overlay" onClick={() => setHienThiForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Thêm môn học mới</h3>
              <button className="modal-close" onClick={() => setHienThiForm(false)}>
                ×
              </button>
            </div>
            
            <div className="form-group">
              <label>Tên môn học:</label>
              <input
                type="text"
                name="name"
                className="form-control"
                value={formData.name}
                onChange={xuLyThayDoiInput}
                placeholder="Nhập tên môn học..."
              />
            </div>
            
            <div className="form-group">
              <label>Mô tả:</label>
              <textarea
                name="description"
                className="form-control"
                value={formData.description}
                onChange={xuLyThayDoiInput}
                placeholder="Nhập mô tả môn học (tùy chọn)..."
                rows="3"
                style={{resize: 'vertical'}}
              />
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

export default QuanLyMonHoc;
