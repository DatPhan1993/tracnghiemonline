import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import DangNhap from './components/Auth/DangNhap';
import DangKy from './components/Auth/DangKy';
import DashboardHocSinh from './components/HocSinh/DashboardHocSinh';
import LamBaiThi from './components/HocSinh/LamBaiThi';
import LichSuThi from './components/HocSinh/LichSuThi';
import ThongKeCaNhan from './components/HocSinh/ThongKeCaNhan';
import DashboardGiaoVien from './components/GiaoVien/DashboardGiaoVien';
import QuanLyCauHoi from './components/GiaoVien/QuanLyCauHoi';
import QuanLyDeThi from './components/GiaoVien/QuanLyDeThi';
import XemKetQua from './components/GiaoVien/XemKetQua';
import DashboardAdmin from './components/Admin/DashboardAdmin';
import { layThongTinNguoiDung } from './utils/auth';

// Component bảo vệ route - yêu cầu đăng nhập
const ProtectedRoute = ({ children, requireRole }) => {
  const nguoiDung = layThongTinNguoiDung();
  
  if (!nguoiDung) {
    return <Navigate to="/dangnhap" />;
  }
  
  if (requireRole && nguoiDung.role !== requireRole) {
    return <Navigate to="/" />;
  }
  
  return children;
};

// Component chuyển hướng trang chủ dựa theo role
const HomePage = () => {
  const nguoiDung = layThongTinNguoiDung();
  
  if (!nguoiDung) {
    return <Navigate to="/dangnhap" />;
  }
  
  if (nguoiDung.role === 'student') {
    return <Navigate to="/hocsinh/dashboard" />;
  }
  
  if (nguoiDung.role === 'teacher') {
    return <Navigate to="/giaovien/dashboard" />;
  }
  
  if (nguoiDung.role === 'admin') {
    return <Navigate to="/admin/dashboard" />;
  }
  
  return <Navigate to="/dangnhap" />;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/dangnhap" element={<DangNhap />} />
        <Route path="/dangky" element={<DangKy />} />
        
        {/* Routes cho học sinh */}
        <Route 
          path="/hocsinh/dashboard" 
          element={
            <ProtectedRoute requireRole="student">
              <DashboardHocSinh />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/hocsinh/lambai/:examId" 
          element={
            <ProtectedRoute requireRole="student">
              <LamBaiThi />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/hocsinh/lichsu" 
          element={
            <ProtectedRoute requireRole="student">
              <LichSuThi />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/hocsinh/thongke" 
          element={
            <ProtectedRoute requireRole="student">
              <ThongKeCaNhan />
            </ProtectedRoute>
          } 
        />
        
        {/* Routes cho giáo viên */}
        <Route 
          path="/giaovien/dashboard" 
          element={
            <ProtectedRoute requireRole="teacher">
              <DashboardGiaoVien />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/giaovien/cauhoi" 
          element={
            <ProtectedRoute requireRole="teacher">
              <QuanLyCauHoi />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/giaovien/dethi" 
          element={
            <ProtectedRoute requireRole="teacher">
              <QuanLyDeThi />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/giaovien/ketqua" 
          element={
            <ProtectedRoute requireRole="teacher">
              <XemKetQua />
            </ProtectedRoute>
          } 
        />
        
        {/* Routes cho admin */}
        <Route 
          path="/admin/dashboard" 
          element={
            <ProtectedRoute requireRole="admin">
              <DashboardAdmin />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;

