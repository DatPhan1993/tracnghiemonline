import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dangXuat } from '../../utils/auth';
import QuanLyNguoiDung from './QuanLyNguoiDung';
import QuanLyMonHoc from './QuanLyMonHoc';
import CauHinhHeThong from './CauHinhHeThong';
import ThongKeTongQuan from './ThongKeTongQuan';
import './Admin.css';

function DashboardAdmin() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('thongke');
  const [thongKe, setThongKe] = useState(null);
  const [dangTai, setDangTai] = useState(true);

  useEffect(() => {
    taiThongKe();
  }, []);

  const taiThongKe = async () => {
    try {
      setDangTai(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/admin/stats', {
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
    } finally {
      setDangTai(false);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'thongke':
        return <ThongKeTongQuan thongKe={thongKe} dangTai={dangTai} />;
      case 'nguoidung':
        return <QuanLyNguoiDung />;
      case 'monhoc':
        return <QuanLyMonHoc />;
      case 'cauhinh':
        return <CauHinhHeThong />;
      default:
        return <ThongKeTongQuan thongKe={thongKe} dangTai={dangTai} />;
    }
  };

  return (
    <div className="admin-container">
      <div className="admin-header">
        <div className="admin-title">
          <h1>🛠️ Quản lý hệ thống</h1>
          <p>Chào mừng Admin!</p>
        </div>
        <div className="admin-actions">
          <button className="btn btn-danger" onClick={dangXuat}>
            Đăng xuất
          </button>
        </div>
      </div>

      <div className="admin-nav">
        <button 
          className={`nav-btn ${activeTab === 'thongke' ? 'active' : ''}`}
          onClick={() => setActiveTab('thongke')}
        >
          📊 Thống kê tổng quan
        </button>
        <button 
          className={`nav-btn ${activeTab === 'nguoidung' ? 'active' : ''}`}
          onClick={() => setActiveTab('nguoidung')}
        >
          👥 Quản lý người dùng
        </button>
        <button 
          className={`nav-btn ${activeTab === 'monhoc' ? 'active' : ''}`}
          onClick={() => setActiveTab('monhoc')}
        >
          📚 Quản lý môn học
        </button>
        <button 
          className={`nav-btn ${activeTab === 'cauhinh' ? 'active' : ''}`}
          onClick={() => setActiveTab('cauhinh')}
        >
          ⚙️ Cấu hình hệ thống
        </button>
      </div>

      <div className="admin-content">
        {renderContent()}
      </div>
    </div>
  );
}

export default DashboardAdmin;
