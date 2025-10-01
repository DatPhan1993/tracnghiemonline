import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { layDanhSachDeThiAPI } from '../../utils/api';
import { layThongTinNguoiDung, dangXuat } from '../../utils/auth';
import '../GiaoVien/GiaoVien.css';
import './HocSinh.css';

function DashboardHocSinh() {
  const navigate = useNavigate();
  const nguoiDung = layThongTinNguoiDung();
  const [danhSachDeThi, setDanhSachDeThi] = useState([]);
  const [baiTapChuaLam, setBaiTapChuaLam] = useState([]);
  const [baiTapDangLam, setBaiTapDangLam] = useState([]);
  const [baiTapHoanThanh, setBaiTapHoanThanh] = useState([]);
  const [baiTapHetHan, setBaiTapHetHan] = useState([]);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState('');
  const [lopLoc, setLopLoc] = useState('');

  useEffect(() => {
    taiDanhSachDeThi();
    taiBaiTap();
  }, [lopLoc]);

  const taiDanhSachDeThi = async () => {
    try {
      setDangTai(true);
      const response = await layDanhSachDeThiAPI(lopLoc);
      setDanhSachDeThi(response.data.danhSachDeThi);
    } catch (error) {
      setLoi('Không thể tải danh sách đề thi');
      console.error(error);
    } finally {
      setDangTai(false);
    }
  };

  const taiBaiTap = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/hocsinh/bai-tap', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Không thể tải danh sách bài tập');
      }
      
      const result = await response.json();
      setBaiTapChuaLam(result.baiTapChuaLam || []);
      setBaiTapDangLam(result.baiTapDangLam || []);
      setBaiTapHoanThanh(result.baiTapHoanThanh || []);
      setBaiTapHetHan(result.baiTapHetHan || []);
    } catch (error) {
      console.error('Lỗi tải bài tập:', error);
    }
  };

  const batDauLamBai = (examId) => {
    navigate(`/hocsinh/lambai/${examId}`);
  };

  const batDauLamBaiTap = async (assignmentId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/hocsinh/bat-dau-lam-bai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ assignmentId })
      });

      const result = await response.json();

      if (response.ok) {
        // Chuyển đến trang làm bài với assignmentId
        navigate(`/hocsinh/lambai/${result.assignment.examId}?assignmentId=${assignmentId}`);
      } else {
        alert(result.message || 'Có lỗi xảy ra khi bắt đầu làm bài');
      }
    } catch (error) {
      console.error('Lỗi bắt đầu làm bài:', error);
      alert('Có lỗi xảy ra khi bắt đầu làm bài');
    }
  };

  const dinhDangThoiGian = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
  };

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>Xin chào, {nguoiDung?.username}!</h1>
          <p className="subtitle">Chọn một đề thi để bắt đầu làm bài</p>
        </div>
        <div>
          <button className="btn btn-info mr-2" onClick={() => navigate('/hocsinh/thongke')}>
            📊 Thống kê cá nhân
          </button>
          <button className="btn btn-secondary mr-2" onClick={() => navigate('/hocsinh/lichsu')}>
            Lịch sử thi
          </button>
          <button className="btn btn-danger" onClick={dangXuat}>
            Đăng xuất
          </button>
        </div>
      </div>

      {loi && <div className="alert alert-error">{loi}</div>}

      {/* Bài tập được giao */}
      {(baiTapChuaLam.length > 0 || baiTapDangLam.length > 0 || baiTapHoanThanh.length > 0 || baiTapHetHan.length > 0) && (
        <div className="card" style={{marginBottom: '20px'}}>
          <h3>📝 Bài tập được giao</h3>
          
          {/* Bài tập chưa làm */}
          {baiTapChuaLam.length > 0 && (
            <div style={{marginBottom: '20px'}}>
              <h4 style={{color: '#667eea', marginBottom: '10px'}}>📋 Chưa làm ({baiTapChuaLam.length})</h4>
              <div className="exam-grid">
                {baiTapChuaLam.map((bt) => (
                  <div key={bt.id} className="exam-card" style={{borderLeft: '4px solid #667eea'}}>
                    <div className="exam-card-header">
                      <h4>{bt.examTitle}</h4>
                      <div>
                        <span className="subject-badge" style={{background: '#764ba2', marginRight: '5px'}}>Lớp {bt.grade}</span>
                        <span className="subject-badge">{bt.subjectName}</span>
                      </div>
                    </div>
                    <p className="exam-description">{bt.description}</p>
                    <div className="exam-info">
                      <div className="info-item">
                        <span className="info-label">Giáo viên:</span>
                        <span className="info-value">{bt.teacherName}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Bắt đầu:</span>
                        <span className="info-value">{dinhDangThoiGian(bt.startTime)}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Kết thúc:</span>
                        <span className="info-value">{dinhDangThoiGian(bt.endTime)}</span>
                      </div>
                    </div>
                    <button 
                      className="btn btn-primary btn-block mt-3"
                      onClick={() => batDauLamBaiTap(bt.id)}
                    >
                      Bắt đầu làm bài
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bài tập đang làm */}
          {baiTapDangLam.length > 0 && (
            <div style={{marginBottom: '20px'}}>
              <h4 style={{color: '#f6ad55', marginBottom: '10px'}}>⏳ Đang làm ({baiTapDangLam.length})</h4>
              <div className="exam-grid">
                {baiTapDangLam.map((bt) => (
                  <div key={bt.id} className="exam-card" style={{borderLeft: '4px solid #f6ad55'}}>
                    <div className="exam-card-header">
                      <h4>{bt.examTitle}</h4>
                      <div>
                        <span className="subject-badge" style={{background: '#764ba2', marginRight: '5px'}}>Lớp {bt.grade}</span>
                        <span className="subject-badge">{bt.subjectName}</span>
                      </div>
                    </div>
                    <p className="exam-description">{bt.description}</p>
                    <div className="exam-info">
                      <div className="info-item">
                        <span className="info-label">Giáo viên:</span>
                        <span className="info-value">{bt.teacherName}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Kết thúc:</span>
                        <span className="info-value">{dinhDangThoiGian(bt.endTime)}</span>
                      </div>
                    </div>
                    <button 
                      className="btn btn-warning btn-block mt-3"
                      onClick={() => batDauLamBai(bt.examId)}
                    >
                      Tiếp tục làm bài
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bài tập hoàn thành */}
          {baiTapHoanThanh.length > 0 && (
            <div style={{marginBottom: '20px'}}>
              <h4 style={{color: '#48bb78', marginBottom: '10px'}}>✅ Đã hoàn thành ({baiTapHoanThanh.length})</h4>
              <div className="exam-grid">
                {baiTapHoanThanh.map((bt) => (
                  <div key={bt.id} className="exam-card" style={{borderLeft: '4px solid #48bb78'}}>
                    <div className="exam-card-header">
                      <h4>{bt.examTitle}</h4>
                      <div>
                        <span className="subject-badge" style={{background: '#764ba2', marginRight: '5px'}}>Lớp {bt.grade}</span>
                        <span className="subject-badge">{bt.subjectName}</span>
                      </div>
                    </div>
                    <p className="exam-description">{bt.description}</p>
                    <div className="exam-info">
                      <div className="info-item">
                        <span className="info-label">Giáo viên:</span>
                        <span className="info-value">{bt.teacherName}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Trạng thái:</span>
                        <span className="info-value" style={{color: '#48bb78', fontWeight: 'bold'}}>✅ Hoàn thành</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bài tập hết hạn */}
          {baiTapHetHan.length > 0 && (
            <div style={{marginBottom: '20px'}}>
              <h4 style={{color: '#e53e3e', marginBottom: '10px'}}>❌ Hết hạn ({baiTapHetHan.length})</h4>
              <div className="exam-grid">
                {baiTapHetHan.map((bt) => (
                  <div key={bt.id} className="exam-card" style={{borderLeft: '4px solid #e53e3e', opacity: 0.7}}>
                    <div className="exam-card-header">
                      <h4>{bt.examTitle}</h4>
                      <div>
                        <span className="subject-badge" style={{background: '#764ba2', marginRight: '5px'}}>Lớp {bt.grade}</span>
                        <span className="subject-badge">{bt.subjectName}</span>
                      </div>
                    </div>
                    <p className="exam-description">{bt.description}</p>
                    <div className="exam-info">
                      <div className="info-item">
                        <span className="info-label">Giáo viên:</span>
                        <span className="info-value">{bt.teacherName}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Kết thúc:</span>
                        <span className="info-value">{dinhDangThoiGian(bt.endTime)}</span>
                      </div>
                      <div className="info-item">
                        <span className="info-label">Trạng thái:</span>
                        <span className="info-value" style={{color: '#e53e3e', fontWeight: 'bold'}}>❌ Hết hạn</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card" style={{marginBottom: '20px'}}>
        <div className="filter-group">
          <label>Lọc theo lớp:</label>
          <select 
            className="form-control" 
            value={lopLoc} 
            onChange={(e) => setLopLoc(e.target.value)}
            style={{ width: '200px' }}
          >
            <option value="">Tất cả lớp</option>
            <option value="10">Lớp 10</option>
            <option value="11">Lớp 11</option>
            <option value="12">Lớp 12</option>
          </select>
        </div>
      </div>

      {dangTai ? (
        <div className="loading">Đang tải danh sách đề thi...</div>
      ) : (
        <div className="exam-grid">
          {danhSachDeThi.length === 0 ? (
            <div className="card">
              <p className="text-center">Chưa có đề thi nào</p>
            </div>
          ) : (
            danhSachDeThi.map((deThi) => (
              <div key={deThi.id} className="exam-card">
                <div className="exam-card-header">
                  <h3>{deThi.title}</h3>
                  <div>
                    <span className="subject-badge" style={{background: '#764ba2', marginRight: '5px'}}>Lớp {deThi.grade}</span>
                    <span className="subject-badge">{deThi.subjectName}</span>
                  </div>
                </div>
                <p className="exam-description">{deThi.description}</p>
                <div className="exam-info">
                  <div className="info-item">
                    <span className="info-label">Số câu hỏi:</span>
                    <span className="info-value">{deThi.soLuongCauHoi} câu</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Thời gian:</span>
                    <span className="info-value">{deThi.timeLimit} phút</span>
                  </div>
                  {deThi.createdByName && (
                    <div className="info-item">
                      <span className="info-label">Giáo viên:</span>
                      <span className="info-value">{deThi.createdByName}</span>
                    </div>
                  )}
                </div>
                <button 
                  className="btn btn-primary btn-block mt-3"
                  onClick={() => batDauLamBai(deThi.id)}
                >
                  Bắt đầu làm bài
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default DashboardHocSinh;

