import React from 'react';
import { useNavigate } from 'react-router-dom';
import { layThongTinNguoiDung, dangXuat } from '../../utils/auth';
import './GiaoVien.css';

function DashboardGiaoVien() {
  const navigate = useNavigate();
  const nguoiDung = layThongTinNguoiDung();

  const cacChucNang = [
    {
      title: 'Quản lý câu hỏi',
      description: 'Thêm, sửa, xóa câu hỏi trong ngân hàng câu hỏi',
      icon: '❓',
      path: '/giaovien/cauhoi',
      color: '#667eea'
    },
    {
      title: 'Quản lý đề thi',
      description: 'Tạo đề thi từ ngân hàng câu hỏi',
      icon: '📝',
      path: '/giaovien/dethi',
      color: '#48bb78'
    },
    {
      title: 'Xem kết quả',
      description: 'Xem điểm số và thống kê của học sinh',
      icon: '📊',
      path: '/giaovien/ketqua',
      color: '#f6ad55'
    }
  ];

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>Xin chào, Giáo viên {nguoiDung?.username}!</h1>
          <p className="subtitle">Chọn chức năng bạn muốn thực hiện</p>
        </div>
        <div>
          <button className="btn btn-danger" onClick={dangXuat}>
            Đăng xuất
          </button>
        </div>
      </div>

      <div className="function-grid">
        {cacChucNang.map((chucNang, index) => (
          <div 
            key={index} 
            className="function-card"
            onClick={() => navigate(chucNang.path)}
            style={{ borderTopColor: chucNang.color }}
          >
            <div className="function-icon" style={{ background: chucNang.color }}>
              {chucNang.icon}
            </div>
            <h3>{chucNang.title}</h3>
            <p>{chucNang.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default DashboardGiaoVien;

