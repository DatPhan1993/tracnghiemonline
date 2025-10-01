// Lưu token vào localStorage
export const luuToken = (token) => {
  localStorage.setItem('token', token);
};

// Lưu thông tin người dùng
export const luuThongTinNguoiDung = (nguoiDung) => {
  localStorage.setItem('nguoiDung', JSON.stringify(nguoiDung));
};

// Lấy token
export const layToken = () => {
  return localStorage.getItem('token');
};

// Lấy thông tin người dùng
export const layThongTinNguoiDung = () => {
  const nguoiDung = localStorage.getItem('nguoiDung');
  return nguoiDung ? JSON.parse(nguoiDung) : null;
};

// Đăng xuất
export const dangXuat = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('nguoiDung');
  window.location.href = '/dangnhap';
};

// Kiểm tra đã đăng nhập chưa
export const kiemTraDangNhap = () => {
  return !!layToken();
};

