const mysql = require('mysql2');
require('dotenv').config();

// Tạo connection pool để quản lý kết nối hiệu quả
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'thi_trac_nghiem',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  acquireTimeout: 60000,
  timeout: 60000,
  reconnect: true
});

// Sử dụng promise để dễ dàng làm việc với async/await
const promisePool = pool.promise();

// Hàm kiểm tra kết nối database
async function checkDatabaseConnection() {
  try {
    const connection = await promisePool.getConnection();
    await connection.ping();
    connection.release();
    console.log('✅ Kết nối database thành công!');
    console.log('📊 Database:', process.env.DB_NAME || 'thi_trac_nghiem');
    return true;
  } catch (err) {
    console.error('❌ Lỗi kết nối database:', err.message);
    console.error('❌ Chi tiết lỗi:', err);
    
    // Kiểm tra các vấn đề phổ biến
    if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('❌ Lỗi xác thực database. Vui lòng kiểm tra username/password');
    } else if (err.code === 'ER_BAD_DB_ERROR') {
      console.error('❌ Database không tồn tại. Vui lòng tạo database "thi_trac_nghiem"');
    } else if (err.code === 'ECONNREFUSED') {
      console.error('❌ Không thể kết nối đến MySQL server. Vui lòng kiểm tra MySQL có đang chạy không');
    }
    return false;
  }
}

// Kiểm tra kết nối ngay khi khởi động
checkDatabaseConnection();

// Export cả promisePool và hàm checkConnection
module.exports = {
  db: promisePool,
  checkConnection: checkDatabaseConnection
};

