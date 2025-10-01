import React from 'react';

function ThongKeTongQuan({ thongKe, dangTai }) {
  if (dangTai) {
    return (
      <div className="loading">
        Đang tải thống kê tổng quan...
      </div>
    );
  }

  if (!thongKe) {
    return (
      <div className="alert alert-error">
        Không thể tải thống kê tổng quan
      </div>
    );
  }

  const { userStats, subjectStats, examStats, assignmentStats } = thongKe;

  // Tính tổng số người dùng
  const tongSoNguoiDung = userStats.reduce((total, user) => total + user.soLuong, 0);
  
  // Tìm số lượng theo từng role
  const soAdmin = userStats.find(u => u.role === 'admin')?.soLuong || 0;
  const soGiaoVien = userStats.find(u => u.role === 'teacher')?.soLuong || 0;
  const soHocSinh = userStats.find(u => u.role === 'student')?.soLuong || 0;

  // Tính tỷ lệ đậu
  const tyLeDau = examStats.tongSoBaiThi > 0 
    ? Math.round((examStats.soBaiDau / examStats.tongSoBaiThi) * 100 * 10) / 10 
    : 0;

  return (
    <div>
      <h2>📊 Thống kê tổng quan hệ thống</h2>
      
      {/* Thống kê người dùng */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{tongSoNguoiDung}</div>
          <div className="stat-label">Tổng người dùng</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{soAdmin}</div>
          <div className="stat-label">Admin</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{soGiaoVien}</div>
          <div className="stat-label">Giáo viên</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{soHocSinh}</div>
          <div className="stat-label">Học sinh</div>
        </div>
      </div>

      {/* Thống kê môn học và nội dung */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{subjectStats.tongSoMonHoc || 0}</div>
          <div className="stat-label">Môn học</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{subjectStats.tongSoCauHoi || 0}</div>
          <div className="stat-label">Câu hỏi</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{subjectStats.tongSoDeThi || 0}</div>
          <div className="stat-label">Đề thi</div>
        </div>
      </div>

      {/* Thống kê bài thi */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{examStats.tongSoBaiThi || 0}</div>
          <div className="stat-label">Tổng bài thi</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{examStats.soHocSinhThi || 0}</div>
          <div className="stat-label">Học sinh đã thi</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{examStats.diemTrungBinh || 0}</div>
          <div className="stat-label">Điểm trung bình</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{color: '#48bb78'}}>
            {tyLeDau}%
          </div>
          <div className="stat-label">Tỷ lệ đậu</div>
        </div>
      </div>

      {/* Thống kê bài tập */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{assignmentStats.tongSoBaiTap || 0}</div>
          <div className="stat-label">Bài tập được giao</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{color: '#48bb78'}}>
            {assignmentStats.daHoanThanh || 0}
          </div>
          <div className="stat-label">Đã hoàn thành</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{color: '#ed8936'}}>
            {assignmentStats.dangLam || 0}
          </div>
          <div className="stat-label">Đang làm</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{color: '#e53e3e'}}>
            {assignmentStats.daHetHan || 0}
          </div>
          <div className="stat-label">Đã hết hạn</div>
        </div>
      </div>

      {/* Biểu đồ phân bố người dùng */}
      <div style={{marginTop: '30px'}}>
        <h3>📈 Phân bố người dùng</h3>
        <div style={{
          background: '#f7fafc',
          padding: '20px',
          borderRadius: '15px',
          border: '2px solid #e2e8f0'
        }}>
          <div style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
            {userStats.map((user, index) => {
              const percentage = tongSoNguoiDung > 0 
                ? Math.round((user.soLuong / tongSoNguoiDung) * 100 * 10) / 10 
                : 0;
              
              const roleLabels = {
                'admin': '👑 Admin',
                'teacher': '👨‍🏫 Giáo viên', 
                'student': '👨‍🎓 Học sinh'
              };
              
              const roleColors = {
                'admin': '#e53e3e',
                'teacher': '#4299e1',
                'student': '#48bb78'
              };
              
              return (
                <div key={index} style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
                  <div style={{minWidth: '120px', fontWeight: '600', color: '#2d3748'}}>
                    {roleLabels[user.role] || user.role}
                  </div>
                  <div style={{
                    flex: 1,
                    height: '25px',
                    background: '#e2e8f0',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    position: 'relative'
                  }}>
                    <div style={{
                      width: `${percentage}%`,
                      height: '100%',
                      background: roleColors[user.role] || '#667eea',
                      borderRadius: '12px',
                      transition: 'width 0.3s ease'
                    }}></div>
                    <div style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      color: '#2d3748',
                      fontWeight: '600',
                      fontSize: '0.9rem'
                    }}>
                      {user.soLuong} người ({percentage}%)
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ThongKeTongQuan;
