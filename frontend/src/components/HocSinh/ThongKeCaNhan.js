import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dangXuat } from '../../utils/auth';
import './HocSinh.css';

function ThongKeCaNhan() {
  const navigate = useNavigate();
  const [thongKe, setThongKe] = useState(null);
  const [dangTai, setDangTai] = useState(true);

  useEffect(() => {
    taiThongKe();
  }, []);

  const taiThongKe = async () => {
    try {
      setDangTai(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/hocsinh/thongke', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Không thể tải thống kê');
      }

      const result = await response.json();
      setThongKe(result);
    } catch (error) {
      console.error('Lỗi tải thống kê:', error);
      alert('Không thể tải thống kê cá nhân');
    } finally {
      setDangTai(false);
    }
  };

  const dinhDangNgayGio = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
  };

  const dinhDangThang = (thang) => {
    const [year, month] = thang.split('-');
    const thangNames = [
      'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
      'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];
    return `${thangNames[parseInt(month) - 1]} ${year}`;
  };

  const layMauTheoDiem = (diem) => {
    if (diem >= 8) return '#48bb78'; // Xanh lá
    if (diem >= 6.5) return '#f6ad55'; // Vàng
    if (diem >= 5) return '#ed8936'; // Cam
    return '#e53e3e'; // Đỏ
  };

  if (dangTai) {
    return (
      <div className="container">
        <div className="loading">Đang tải thống kê...</div>
      </div>
    );
  }

  if (!thongKe) {
    return (
      <div className="container">
        <div className="alert alert-error">Không thể tải thống kê</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>📊 Thống kê cá nhân</h1>
          <p className="subtitle">Theo dõi tiến độ học tập của bạn</p>
        </div>
        <div>
          <button className="btn btn-secondary mr-2" onClick={() => navigate('/hocsinh/dashboard')}>
            Về trang chủ
          </button>
          <button className="btn btn-danger" onClick={dangXuat}>
            Đăng xuất
          </button>
        </div>
      </div>

      {/* Tổng quan thống kê */}
      <div className="card" style={{marginBottom: '20px'}}>
        <h3>📈 Tổng quan</h3>
        <div className="statistics-container">
          <div className="stat-card">
            <div className="stat-value">{thongKe.tongQuan.tongSoBaiThi}</div>
            <div className="stat-label">Tổng số bài thi</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{color: '#48bb78'}}>{thongKe.tongQuan.soBaiDau}</div>
            <div className="stat-label">Bài đậu</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{color: '#e53e3e'}}>{thongKe.tongQuan.soBaiTruot}</div>
            <div className="stat-label">Bài trượt</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{color: layMauTheoDiem(thongKe.tongQuan.diemTrungBinh)}}>
              {thongKe.tongQuan.diemTrungBinh || 0}
            </div>
            <div className="stat-label">Điểm trung bình</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{color: '#667eea'}}>{thongKe.tongQuan.diemCaoNhat || 0}</div>
            <div className="stat-label">Điểm cao nhất</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{color: '#f6ad55'}}>{thongKe.tongQuan.phanTramDung}%</div>
            <div className="stat-label">Tỷ lệ đúng</div>
          </div>
        </div>

        <div className="progress-info" style={{marginTop: '20px'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '10px'}}>
            <span>Tỷ lệ đậu: {thongKe.tongQuan.phanTramDau}%</span>
            <span>{thongKe.tongQuan.soBaiDau}/{thongKe.tongQuan.tongSoBaiThi} bài</span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{
                width: `${thongKe.tongQuan.phanTramDau}%`,
                backgroundColor: '#48bb78'
              }}
            ></div>
          </div>
        </div>
      </div>

      {/* Thống kê theo môn học */}
      {thongKe.thongKeMonHoc.length > 0 && (
        <div className="card" style={{marginBottom: '20px'}}>
          <h3>📚 Thống kê theo môn học</h3>
          <div className="exam-grid">
            {thongKe.thongKeMonHoc.map((monHoc, index) => (
              <div key={monHoc.subjectId} className="exam-card">
                <div className="exam-card-header">
                  <h4>{monHoc.monHoc}</h4>
                  <div className="stat-badge">
                    {monHoc.soLuotThi} lần thi
                  </div>
                </div>
                <div className="exam-info">
                  <div className="info-item">
                    <span className="info-label">Điểm TB:</span>
                    <span className="info-value" style={{color: layMauTheoDiem(monHoc.diemTrungBinh)}}>
                      {monHoc.diemTrungBinh}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Cao nhất:</span>
                    <span className="info-value">{monHoc.diemCaoNhat}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Đậu:</span>
                    <span className="info-value" style={{color: '#48bb78'}}>{monHoc.soBaiDau}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Trượt:</span>
                    <span className="info-value" style={{color: '#e53e3e'}}>{monHoc.soBaiTruot}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Thống kê theo tháng */}
      {thongKe.thongKeThang.length > 0 && (
        <div className="card" style={{marginBottom: '20px'}}>
          <h3>📅 Thống kê theo tháng (6 tháng gần nhất)</h3>
          <div className="exam-grid">
            {thongKe.thongKeThang.map((thang, index) => (
              <div key={thang.thang} className="exam-card">
                <div className="exam-card-header">
                  <h4>{dinhDangThang(thang.thang)}</h4>
                  <div className="stat-badge">
                    {thang.soLuotThi} lần thi
                  </div>
                </div>
                <div className="exam-info">
                  <div className="info-item">
                    <span className="info-label">Điểm TB:</span>
                    <span className="info-value" style={{color: layMauTheoDiem(thang.diemTrungBinh)}}>
                      {thang.diemTrungBinh}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Cao nhất:</span>
                    <span className="info-value">{thang.diemCaoNhat}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Thống kê bài tập được giao */}
      <div className="card" style={{marginBottom: '20px'}}>
        <h3>📝 Bài tập được giao</h3>
        <div className="statistics-container">
          <div className="stat-card">
            <div className="stat-value">{thongKe.thongKeBaiTap.tongSoBaiTap}</div>
            <div className="stat-label">Tổng số bài</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{color: '#48bb78'}}>{thongKe.thongKeBaiTap.daHoanThanh}</div>
            <div className="stat-label">Đã hoàn thành</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{color: '#f6ad55'}}>{thongKe.thongKeBaiTap.dangLam}</div>
            <div className="stat-label">Đang làm</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{color: '#e53e3e'}}>{thongKe.thongKeBaiTap.daHetHan}</div>
            <div className="stat-label">Đã hết hạn</div>
          </div>
        </div>
      </div>

      {/* Bài thi gần đây */}
      {thongKe.baiThiGanDay.length > 0 && (
        <div className="card">
          <h3>🕒 Bài thi gần đây</h3>
          <div className="exam-list">
            {thongKe.baiThiGanDay.map((baiThi, index) => (
              <div key={baiThi.id} className="exam-item">
                <div className="exam-item-header">
                  <h4>{baiThi.examTitle}</h4>
                  <div className="score-badge" style={{
                    backgroundColor: layMauTheoDiem(baiThi.score)
                  }}>
                    {baiThi.score} điểm
                  </div>
                </div>
                <div className="exam-item-info">
                  <div className="info-item">
                    <span className="info-label">Môn học:</span>
                    <span className="info-value">{baiThi.subjectName}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Lớp:</span>
                    <span className="info-value">{baiThi.grade}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Kết quả:</span>
                    <span className="info-value">
                      {baiThi.correctAnswers}/{baiThi.totalQuestions} câu đúng
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Thời gian nộp:</span>
                    <span className="info-value">{dinhDangNgayGio(baiThi.submitTime)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {thongKe.tongQuan.tongSoBaiThi === 0 && (
        <div className="card">
          <div className="text-center" style={{padding: '40px'}}>
            <h3>📊 Chưa có dữ liệu thống kê</h3>
            <p>Bạn chưa làm bài thi nào. Hãy bắt đầu làm bài để xem thống kê!</p>
            <button 
              className="btn btn-primary"
              onClick={() => navigate('/hocsinh/dashboard')}
            >
              Làm bài thi ngay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ThongKeCaNhan;
