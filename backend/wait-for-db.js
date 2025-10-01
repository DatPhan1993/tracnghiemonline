#!/usr/bin/env node

const mysql = require('mysql2');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'thi_trac_nghiem',
  connectTimeout: 10000,
  acquireTimeout: 10000
};

async function waitForDatabase() {
  console.log('🔄 Đang chờ database sẵn sàng...');
  
  let attempts = 0;
  const maxAttempts = 30; // 30 attempts = 5 minutes
  
  while (attempts < maxAttempts) {
    try {
      const connection = mysql.createConnection(dbConfig);
      
      await new Promise((resolve, reject) => {
        connection.connect((err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      });
      
      connection.end();
      console.log('✅ Database đã sẵn sàng!');
      return true;
      
    } catch (error) {
      attempts++;
      console.log(`⏳ Lần thử ${attempts}/${maxAttempts}: ${error.message}`);
      
      if (attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 10000)); // Đợi 10 giây
      }
    }
  }
  
  console.error('❌ Không thể kết nối database sau', maxAttempts, 'lần thử');
  process.exit(1);
}

// Chạy nếu được gọi trực tiếp
if (require.main === module) {
  waitForDatabase();
}

module.exports = waitForDatabase;
