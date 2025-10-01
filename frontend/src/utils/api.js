import axios from 'axios';
import { layToken } from './auth';

const API_URL = 'http://localhost:3001/api';

// Tạo instance axios với config mặc định
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor để tự động thêm token vào header
api.interceptors.request.use(
  (config) => {
    const token = layToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor để xử lý lỗi response
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token hết hạn hoặc không hợp lệ
      localStorage.removeItem('token');
      localStorage.removeItem('nguoiDung');
      window.location.href = '/dangnhap';
    }
    return Promise.reject(error);
  }
);

// ===== AUTH API =====
export const dangKyAPI = (data) => api.post('/auth/dangky', data);
export const dangNhapAPI = (data) => api.post('/auth/dangnhap', data);

// ===== HỌC SINH API =====
export const layDanhSachDeThiAPI = (grade) => {
  const params = grade ? `?grade=${grade}` : '';
  return api.get(`/hocsinh/dethi${params}`);
};
export const layChiTietDeThiAPI = (id) => api.get(`/hocsinh/dethi/${id}`);
export const nopBaiThiAPI = (data) => api.post('/hocsinh/nopbai', data);
export const layLichSuThiAPI = () => api.get('/hocsinh/ketqua');

// ===== GIÁO VIÊN API =====

// Môn học
export const layDanhSachMonHocAPI = () => api.get('/giaovien/monhoc');

// Câu hỏi
export const layDanhSachCauHoiAPI = (subjectId, grade) => {
  const params = new URLSearchParams();
  if (subjectId) params.append('subjectId', subjectId);
  if (grade) params.append('grade', grade);
  const queryString = params.toString() ? `?${params.toString()}` : '';
  return api.get(`/giaovien/cauhoi${queryString}`);
};
export const layChiTietCauHoiAPI = (id) => api.get(`/giaovien/cauhoi/${id}`);
export const themCauHoiAPI = (data) => api.post('/giaovien/cauhoi', data);
export const capNhatCauHoiAPI = (id, data) => api.put(`/giaovien/cauhoi/${id}`, data);
export const xoaCauHoiAPI = (id) => api.delete(`/giaovien/cauhoi/${id}`);
export const uploadCauHoiAPI = (formData) => {
  return api.post('/giaovien/cauhoi/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};
export const uploadImageCauHoiAPI = (formData) => {
  return api.post('/giaovien/cauhoi/upload-image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};
export const taoCauHoiBangAIAPI = (data) => api.post('/giaovien/cauhoi/ai', data);

// Đề thi
export const layDanhSachDeThiGVAPI = () => api.get('/giaovien/dethi');
export const layChiTietDeThiGVAPI = (id) => api.get(`/giaovien/dethi/${id}`);
export const taoDeThiAPI = (data) => api.post('/giaovien/dethi', data);
export const capNhatDeThiAPI = (id, data) => api.put(`/giaovien/dethi/${id}`, data);
export const xoaDeThiAPI = (id) => api.delete(`/giaovien/dethi/${id}`);

// Kết quả
export const layDanhSachKetQuaAPI = (examId) => {
  const params = examId ? `?examId=${examId}` : '';
  return api.get(`/giaovien/ketqua${params}`);
};
export const layThongKeDeThiAPI = (examId) => api.get(`/giaovien/thongke/${examId}`);

export default api;

