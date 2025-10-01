const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { xacThucToken, kiemTraGiaoVien } = require('../middleware/auth');
const upload = require('../middleware/upload');
const uploadImage = require('../middleware/uploadImage');
const { parseFile } = require('../utils/parseFile');
const { extractImagesFromWord } = require('../utils/extractImagesFromWord');
const { taoCauHoiBangAI, validateCauHoiAI, testGroqAPIKey, taoCauHoiFallback } = require('../services/aiService');
const fs = require('fs');
const path = require('path');

// ===== KIỂM TRA AI SERVICE =====

// Test GROQ API key
router.get('/ai/test', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const result = await testGroqAPIKey();
    res.json(result);
  } catch (error) {
    console.error('Lỗi test API key:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Lỗi test API key: ' + error.message 
    });
  }
});

// ===== QUẢN LÝ MÔN HỌC =====

// Lấy danh sách môn học
router.get('/monhoc', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const [danhSachMonHoc] = await db.query('SELECT * FROM Subjects ORDER BY name');
    res.json({ danhSachMonHoc });
  } catch (error) {
    console.error('Lỗi lấy danh sách môn học:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// ===== QUẢN LÝ CÂU HỎI =====

// Lấy danh sách câu hỏi
router.get('/cauhoi', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { subjectId, grade } = req.query;
    
    let query = `
      SELECT 
        q.id, 
        q.subjectId,
        q.grade,
        q.content,
        q.contentImage,
        q.optionA, 
        q.optionB, 
        q.optionC, 
        q.optionD, 
        q.correctAnswer,
        q.hasFormula,
        q.createdAt,
        s.name as subjectName,
        u.username as createdByName
      FROM Questions q
      LEFT JOIN Subjects s ON q.subjectId = s.id
      LEFT JOIN Users u ON q.createdBy = u.id
    `;
    
    const params = [];
    const conditions = [];
    
    if (subjectId) {
      conditions.push('q.subjectId = ?');
      params.push(subjectId);
    }
    
    if (grade) {
      conditions.push('q.grade = ?');
      params.push(grade);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY q.grade, q.createdAt DESC';
    
    const [danhSachCauHoi] = await db.query(query, params);
    res.json({ danhSachCauHoi });
  } catch (error) {
    console.error('Lỗi lấy danh sách câu hỏi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy chi tiết một câu hỏi
router.get('/cauhoi/:id', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;
    const [cauHoi] = await db.query(`
      SELECT 
        q.id,
        q.subjectId,
        q.grade,
        q.content,
        q.optionA,
        q.optionB,
        q.optionC,
        q.optionD,
        q.correctAnswer,
        s.name as subjectName
      FROM Questions q
      LEFT JOIN Subjects s ON q.subjectId = s.id
      WHERE q.id = ?
    `, [id]);

    if (cauHoi.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy câu hỏi' });
    }

    res.json({ cauHoi: cauHoi[0] });
  } catch (error) {
    console.error('Lỗi lấy chi tiết câu hỏi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Upload hình ảnh cho câu hỏi
router.post('/cauhoi/upload-image', xacThucToken, kiemTraGiaoVien, uploadImage.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Vui lòng chọn hình ảnh' });
    }

    const imageUrl = `/uploads/images/${req.file.filename}`;
    
    res.json({ 
      message: 'Upload hình ảnh thành công',
      imageUrl 
    });
  } catch (error) {
    console.error('Lỗi upload hình ảnh:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Tạo câu hỏi bằng AI (đặt trước route /cauhoi để tránh conflict)
router.post('/cauhoi/ai', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    console.log('📥 Nhận request tạo câu hỏi AI:', req.body);
    const { subjectId, grade, chuDe, soLuong, doKho } = req.body;
    const createdBy = req.nguoiDung.id;
    console.log('👤 User ID:', createdBy);

    // Validate input
    if (!subjectId || !grade || !chuDe || !soLuong) {
      console.log('❌ Thiếu thông tin:', { subjectId, grade, chuDe, soLuong });
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
    }

    if (!['10', '11', '12'].includes(grade)) {
      console.log('❌ Lớp không hợp lệ:', grade);
      return res.status(400).json({ message: 'Lớp phải là 10, 11 hoặc 12' });
    }

    const soLuongInt = parseInt(soLuong);
    if (soLuongInt < 1 || soLuongInt > 20) {
      console.log('❌ Số lượng không hợp lệ:', soLuongInt);
      return res.status(400).json({ message: 'Số lượng câu hỏi từ 1 đến 20' });
    }

    // Kiểm tra kết nối database trước khi xử lý
    console.log('🔍 Kiểm tra kết nối database...');
    try {
      const { checkConnection } = require('../config/database');
      const isConnected = await checkConnection();
      if (!isConnected) {
        return res.status(500).json({ 
          message: 'Không thể kết nối đến database', 
          error: 'Database không khả dụng. Vui lòng kiểm tra cấu hình database.'
        });
      }
    } catch (dbError) {
      console.error('❌ Lỗi kiểm tra kết nối database:', dbError);
      return res.status(500).json({ 
        message: 'Lỗi kết nối database', 
        error: 'Không thể kết nối đến database. Vui lòng kiểm tra cấu hình database.'
      });
    }

    // Lấy tên môn học từ database
    console.log('🔍 Lấy thông tin môn học ID:', subjectId);
    let monHoc;
    try {
      [monHoc] = await db.query('SELECT name FROM Subjects WHERE id = ?', [subjectId]);
      if (monHoc.length === 0) {
        console.log('❌ Không tìm thấy môn học ID:', subjectId);
        return res.status(404).json({ message: 'Không tìm thấy môn học' });
      }
    } catch (dbError) {
      console.error('❌ Lỗi kết nối database khi lấy môn học:', dbError);
      return res.status(500).json({ 
        message: 'Lỗi kết nối database', 
        error: 'Không thể kết nối đến database. Vui lòng kiểm tra cấu hình database.'
      });
    }

    const tenMonHoc = monHoc[0].name;
    console.log('✅ Tên môn học:', tenMonHoc);

    // Gọi AI để tạo câu hỏi
    console.log('🤖 Gọi AI service...');
    let danhSachCauHoiAI;
    let suDungFallback = false;
    
    try {
      danhSachCauHoiAI = await taoCauHoiBangAI({
        monHoc: tenMonHoc,
        chuDe,
        soLuong: soLuongInt,
        doKho: doKho || 'trungbinh',
        lop: grade
      });
      console.log('✅ AI service hoàn thành, số câu hỏi:', danhSachCauHoiAI.length);
    } catch (aiError) {
      if (aiError.message.includes('API_KEY_HET_QUOTA')) {
        console.log('⚠️ API hết quota, sử dụng chế độ fallback...');
        danhSachCauHoiAI = await taoCauHoiFallback({
          monHoc: tenMonHoc,
          chuDe,
          soLuong: soLuongInt,
          doKho: doKho || 'trungbinh',
          lop: grade
        });
        suDungFallback = true;
        console.log('✅ Fallback service hoàn thành, số câu hỏi:', danhSachCauHoiAI.length);
      } else {
        throw aiError; // Nếu lỗi khác thì throw lại
      }
    }

    // Validate và lưu vào database
    let soLuongThanhCong = 0;
    const danhSachLoi = [];
    const danhSachCauHoiDaLuu = [];

    // Hàm decode HTML entities và sửa ký hiệu toán học
    const decodeMathSymbols = (text) => {
      if (!text) return text;
      
      return text
        // Decode HTML entities
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&nbsp;/g, ' ')
        // Sửa ký hiệu toán học
        .replace(/f''\(/g, "f''(")
        .replace(/f'\(/g, "f'(")
        .replace(/(\w+)''\(/g, "$1''(")
        .replace(/(\w+)'\(/g, "$1'(")
        // Sửa ký hiệu infinity
        .replace(/oo/g, "∞")
        .replace(/infinity/g, "∞")
        // Sửa ký hiệu khác
        .replace(/sqrt\(/g, "√(")
        .replace(/pi/g, "π")
        .replace(/alpha/g, "α")
        .replace(/beta/g, "β")
        .replace(/gamma/g, "γ")
        .replace(/delta/g, "δ")
        .replace(/epsilon/g, "ε")
        .replace(/theta/g, "θ")
        .replace(/lambda/g, "λ")
        .replace(/mu/g, "μ")
        .replace(/sigma/g, "σ")
        .replace(/phi/g, "φ")
        .replace(/omega/g, "ω");
    };

    for (let i = 0; i < danhSachCauHoiAI.length; i++) {
      const cauHoi = danhSachCauHoiAI[i];
      
      // Decode và sửa ký hiệu toán học cho tất cả trường
      const cauHoiDaSua = {
        content: decodeMathSymbols(cauHoi.content),
        optionA: decodeMathSymbols(cauHoi.optionA),
        optionB: decodeMathSymbols(cauHoi.optionB),
        optionC: decodeMathSymbols(cauHoi.optionC),
        optionD: decodeMathSymbols(cauHoi.optionD),
        correctAnswer: cauHoi.correctAnswer
      };
      
      const loi = validateCauHoiAI(cauHoiDaSua);

      if (loi.length === 0) {
        try {
          const [result] = await db.query(
            'INSERT INTO Questions (subjectId, grade, content, contentImage, optionA, optionB, optionC, optionD, correctAnswer, hasFormula, createdBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
              subjectId,
              grade,
              cauHoiDaSua.content,
              null,
              cauHoiDaSua.optionA,
              cauHoiDaSua.optionB,
              cauHoiDaSua.optionC,
              cauHoiDaSua.optionD,
              cauHoiDaSua.correctAnswer.toUpperCase(),
              true, // Đánh dấu có công thức toán học
              createdBy
            ]
          );
          
          soLuongThanhCong++;
          danhSachCauHoiDaLuu.push({
            id: result.insertId,
            ...cauHoiDaSua
          });
          console.log(`✅ Đã lưu câu hỏi ${i + 1} vào database`);
        } catch (error) {
          console.error(`❌ Lỗi lưu câu hỏi ${i + 1}:`, error);
          danhSachLoi.push({
            soThuTu: i + 1,
            content: cauHoiDaSua.content ? cauHoiDaSua.content.substring(0, 50) + '...' : 'Không có nội dung',
            loi: ['Lỗi lưu database: ' + error.message]
          });
        }
      } else {
        danhSachLoi.push({
          soThuTu: i + 1,
          content: cauHoiDaSua.content ? cauHoiDaSua.content.substring(0, 50) + '...' : 'Không có nội dung',
          loi
        });
      }
    }

    res.json({
      message: suDungFallback ? 'Đã tạo câu hỏi từ database (API hết quota)' : 'AI đã tạo câu hỏi',
      ketQua: {
        soLuongThanhCong,
        soLuongLoi: danhSachLoi.length,
        tongSoCau: danhSachCauHoiAI.length,
        danhSachLoi,
        danhSachCauHoiDaLuu,
        suDungFallback,
        ghiChu: suDungFallback ? 'Câu hỏi được tạo từ database do API hết quota' : null
      }
    });

  } catch (error) {
    console.error('❌ Lỗi tạo câu hỏi bằng AI:', error);
    
    // Xử lý các loại lỗi khác nhau
    let errorMessage = 'Lỗi server';
    let statusCode = 500;
    
    if (error.message.includes('GROQ API key chưa được cấu hình') || error.message.includes('API key không hợp lệ')) {
      errorMessage = 'API key không hợp lệ hoặc chưa được cấu hình. Vui lòng kiểm tra GROQ_API_KEY trong file .env';
      statusCode = 400;
    } else if (error.message.includes('Model AI không khả dụng')) {
      errorMessage = 'Model AI không khả dụng. Hệ thống đã thử fallback sang model khác nhưng vẫn thất bại';
      statusCode = 502;
    } else if (error.message.includes('Lỗi kết nối mạng')) {
      errorMessage = 'Lỗi kết nối mạng. Vui lòng kiểm tra kết nối internet';
      statusCode = 503;
    } else if (error.message.includes('Đã vượt quá giới hạn')) {
      errorMessage = 'Đã vượt quá giới hạn sử dụng API. Vui lòng thử lại sau';
      statusCode = 429;
    } else if (error.message.includes('Lỗi server OpenAI')) {
      errorMessage = 'Lỗi server OpenAI. Vui lòng thử lại sau';
      statusCode = 502;
    } else if (error.message.includes('Timeout')) {
      errorMessage = 'Timeout khi gọi AI service. Vui lòng thử lại';
      statusCode = 408;
    } else if (error.message.includes('File .env không tồn tại')) {
      errorMessage = 'File cấu hình .env không tồn tại. Vui lòng tạo file .env với cấu hình cần thiết';
      statusCode = 500;
    } else if (error.message.includes('Database')) {
      errorMessage = 'Lỗi kết nối database. Vui lòng kiểm tra cấu hình database';
      statusCode = 500;
    }
    
    res.status(statusCode).json({ 
      message: errorMessage, 
      error: error.message,
      details: 'Chi tiết lỗi trong console server',
      timestamp: new Date().toISOString()
    });
  }
});

// Upload file câu hỏi (Word/Excel) - đặt trước route /cauhoi để tránh conflict
router.post('/cauhoi/upload', xacThucToken, kiemTraGiaoVien, upload.single('file'), async (req, res) => {
  let filePath = null;
  
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Vui lòng chọn file để upload' });
    }

    const { subjectId, grade } = req.body;
    
    if (!subjectId) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Vui lòng chọn môn học' });
    }

    if (!grade) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Vui lòng chọn lớp' });
    }

    if (!['10', '11', '12'].includes(grade)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Lớp phải là 10, 11 hoặc 12' });
    }

    filePath = req.file.path;
    const createdBy = req.nguoiDung.id;

    // Parse file để lấy danh sách câu hỏi
    const { danhSachCauHoi, danhSachLoi } = await parseFile(filePath);

    // Lưu các câu hỏi hợp lệ vào database
    let soLuongThanhCong = 0;
    const danhSachLoiLuuDB = [];

    for (const cauHoi of danhSachCauHoi) {
      try {
        await db.query(
          'INSERT INTO Questions (subjectId, grade, content, contentImage, optionA, optionB, optionC, optionD, correctAnswer, hasFormula, createdBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [subjectId, grade, cauHoi.content, cauHoi.contentImage || null, cauHoi.optionA, cauHoi.optionB, cauHoi.optionC, cauHoi.optionD, cauHoi.correctAnswer, cauHoi.hasFormula || false, createdBy]
        );
        soLuongThanhCong++;
      } catch (error) {
        danhSachLoiLuuDB.push({
          soThuTu: cauHoi.soThuTu,
          content: cauHoi.content.substring(0, 50) + '...',
          loi: ['Lỗi lưu vào database: ' + error.message]
        });
      }
    }

    // Xóa file sau khi xử lý xong
    fs.unlinkSync(filePath);

    res.json({
      message: 'Upload và xử lý file thành công',
      ketQua: {
        soLuongThanhCong,
        soLuongLoi: danhSachLoi.length + danhSachLoiLuuDB.length,
        tongSoCau: danhSachCauHoi.length + danhSachLoi.length,
        danhSachLoi: [...danhSachLoi, ...danhSachLoiLuuDB]
      }
    });

  } catch (error) {
    // Xóa file nếu có lỗi
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    
    console.error('Lỗi upload file:', error);
    res.status(500).json({ message: 'Lỗi xử lý file', error: error.message });
  }
});

// Upload hình ảnh cho câu hỏi
router.post('/cauhoi/upload-image', xacThucToken, kiemTraGiaoVien, uploadImage.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Vui lòng chọn hình ảnh' });
    }

    const imageUrl = `/uploads/images/${req.file.filename}`;
    
    res.json({ 
      message: 'Upload hình ảnh thành công',
      imageUrl 
    });
  } catch (error) {
    console.error('Lỗi upload hình ảnh:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Thêm câu hỏi mới
router.post('/cauhoi', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { subjectId, grade, content, contentImage, optionA, optionB, optionC, optionD, correctAnswer, hasFormula } = req.body;
    const createdBy = req.nguoiDung.id;

    // Kiểm tra dữ liệu
    if (!subjectId || !grade || !content || !optionA || !optionB || !optionC || !optionD || !correctAnswer) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin câu hỏi bao gồm lớp' });
    }

    if (!['A', 'B', 'C', 'D'].includes(correctAnswer)) {
      return res.status(400).json({ message: 'Đáp án đúng phải là A, B, C hoặc D' });
    }

    if (!['10', '11', '12'].includes(grade)) {
      return res.status(400).json({ message: 'Lớp phải là 10, 11 hoặc 12' });
    }

    const [result] = await db.query(
      'INSERT INTO Questions (subjectId, grade, content, contentImage, optionA, optionB, optionC, optionD, correctAnswer, hasFormula, createdBy) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [subjectId, grade, content, contentImage || null, optionA, optionB, optionC, optionD, correctAnswer, hasFormula || false, createdBy]
    );

    res.status(201).json({ 
      message: 'Thêm câu hỏi thành công',
      questionId: result.insertId
    });
  } catch (error) {
    console.error('Lỗi thêm câu hỏi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật câu hỏi
router.put('/cauhoi/:id', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;
    const { subjectId, grade, content, contentImage, optionA, optionB, optionC, optionD, correctAnswer, hasFormula } = req.body;

    // Kiểm tra dữ liệu
    if (!subjectId || !grade || !content || !optionA || !optionB || !optionC || !optionD || !correctAnswer) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin câu hỏi bao gồm lớp' });
    }

    if (!['A', 'B', 'C', 'D'].includes(correctAnswer)) {
      return res.status(400).json({ message: 'Đáp án đúng phải là A, B, C hoặc D' });
    }

    if (!['10', '11', '12'].includes(grade)) {
      return res.status(400).json({ message: 'Lớp phải là 10, 11 hoặc 12' });
    }

    const [result] = await db.query(
      'UPDATE Questions SET subjectId = ?, grade = ?, content = ?, contentImage = ?, optionA = ?, optionB = ?, optionC = ?, optionD = ?, correctAnswer = ?, hasFormula = ? WHERE id = ?',
      [subjectId, grade, content, contentImage || null, optionA, optionB, optionC, optionD, correctAnswer, hasFormula || false, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy câu hỏi' });
    }

    res.json({ message: 'Cập nhật câu hỏi thành công' });
  } catch (error) {
    console.error('Lỗi cập nhật câu hỏi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa câu hỏi
router.delete('/cauhoi/:id', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query('DELETE FROM Questions WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy câu hỏi' });
    }

    res.json({ message: 'Xóa câu hỏi thành công' });
  } catch (error) {
    console.error('Lỗi xóa câu hỏi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy danh sách câu hỏi từ ngân hàng câu hỏi để chọn xáo trộn
router.get('/cauhoi-nganhang', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { subjectId, grade, chuDe, limit = 100 } = req.query;
    
    let query = `
      SELECT 
        q.id,
        q.content,
        q.contentImage,
        q.optionA,
        q.optionB,
        q.optionC,
        q.optionD,
        q.correctAnswer,
        q.hasFormula,
        q.createdAt,
        s.name as subjectName
      FROM Questions q
      LEFT JOIN Subjects s ON q.subjectId = s.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (subjectId) {
      query += ' AND q.subjectId = ?';
      params.push(subjectId);
    }
    
    if (grade) {
      query += ' AND q.grade = ?';
      params.push(grade);
    }
    
    if (chuDe) {
      query += ' AND (q.content LIKE ? OR q.content LIKE ?)';
      params.push(`%${chuDe}%`, `%${chuDe.toLowerCase()}%`);
    }
    
    query += ` ORDER BY q.createdAt DESC LIMIT ?`;
    params.push(parseInt(limit));
    
    const [danhSachCauHoi] = await db.query(query, params);
    
    res.json({ 
      danhSachCauHoi,
      total: danhSachCauHoi.length
    });
  } catch (error) {
    console.error('Lỗi lấy câu hỏi ngân hàng:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// ===== QUẢN LÝ ĐỀ THI =====

// Lấy danh sách đề thi
router.get('/dethi', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const [danhSachDeThi] = await db.query(`
      SELECT 
        e.id, 
        e.title,
        e.grade,
        e.description, 
        e.timeLimit, 
        e.createdAt,
        s.name as subjectName,
        u.username as createdByName,
        CASE 
          WHEN COUNT(DISTINCT ec.id) > 0 THEN 
            (SELECT COUNT(*) FROM ExamCodeQuestions ecq 
             INNER JOIN ExamCodes ec2 ON ecq.codeId = ec2.id 
             WHERE ec2.examId = e.id AND ec2.codeNumber = '001')
          ELSE COUNT(DISTINCT eq.questionId)
        END as soLuongCauHoi,
        COUNT(DISTINCT ec.id) as soLuongPhienBan,
        CASE 
          WHEN COUNT(DISTINCT ec.id) > 0 THEN 'Có mã đề'
          ELSE 'Không có mã đề'
        END as trangThaiPhienBan
      FROM Exams e
      LEFT JOIN Subjects s ON e.subjectId = s.id
      LEFT JOIN Users u ON e.createdBy = u.id
      LEFT JOIN ExamQuestions eq ON e.id = eq.examId
      LEFT JOIN ExamCodes ec ON e.id = ec.examId
      GROUP BY e.id
      ORDER BY e.grade, e.createdAt DESC
    `);

    res.json({ danhSachDeThi });
  } catch (error) {
    console.error('Lỗi lấy danh sách đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy chi tiết đề thi
router.get('/dethi/:id', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;

    // Lấy thông tin đề thi
    const [deThi] = await db.query(`
      SELECT 
        e.*,
        s.name as subjectName,
        u.username as createdByName
      FROM Exams e
      LEFT JOIN Subjects s ON e.subjectId = s.id
      LEFT JOIN Users u ON e.createdBy = u.id
      WHERE e.id = ?
    `, [id]);

    if (deThi.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi' });
    }

    // Lấy danh sách câu hỏi của đề thi
    const [cauHoi] = await db.query(`
      SELECT 
        q.id, 
        q.content, 
        q.optionA, 
        q.optionB, 
        q.optionC, 
        q.optionD,
        q.correctAnswer
      FROM Questions q
      INNER JOIN ExamQuestions eq ON q.id = eq.questionId
      WHERE eq.examId = ?
      ORDER BY q.id
    `, [id]);

    res.json({ 
      deThi: deThi[0], 
      cauHoi 
    });
  } catch (error) {
    console.error('Lỗi lấy chi tiết đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Tạo đề thi mới
router.post('/dethi', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { subjectId, grade, title, description, timeLimit, questionIds } = req.body;
    const createdBy = req.nguoiDung.id;

    // Kiểm tra dữ liệu
    if (!subjectId || !grade || !title || !timeLimit || !questionIds || !Array.isArray(questionIds) || questionIds.length === 0) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin đề thi bao gồm lớp và chọn ít nhất 1 câu hỏi' });
    }

    if (!['10', '11', '12'].includes(grade)) {
      return res.status(400).json({ message: 'Lớp phải là 10, 11 hoặc 12' });
    }

    // Tạo đề thi
    const [result] = await db.query(
      'INSERT INTO Exams (subjectId, grade, title, description, timeLimit, createdBy) VALUES (?, ?, ?, ?, ?, ?)',
      [subjectId, grade, title, description, timeLimit, createdBy]
    );

    const examId = result.insertId;

    // Thêm câu hỏi vào đề thi
    const values = questionIds.map(qId => [examId, qId]);
    await db.query(
      'INSERT INTO ExamQuestions (examId, questionId) VALUES ?',
      [values]
    );

    res.status(201).json({ 
      message: 'Tạo đề thi thành công',
      examId
    });
  } catch (error) {
    console.error('Lỗi tạo đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xáo trộn đề thi
router.post('/xaotron-dethi', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { subjectId, grade, chuDe, soLuong, doKho, soMaDe, selectedQuestions } = req.body;
    const createdBy = req.nguoiDung.id;

    // Kiểm tra dữ liệu
    if (!subjectId || !grade || !soLuong || !soMaDe) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin bắt buộc' });
    }

    if (!['10', '11', '12'].includes(grade)) {
      return res.status(400).json({ message: 'Lớp phải là 10, 11 hoặc 12' });
    }

    if (soLuong < 1 || soLuong > 50) {
      return res.status(400).json({ message: 'Số lượng câu hỏi phải từ 1 đến 50' });
    }

    if (soMaDe < 2 || soMaDe > 10) {
      return res.status(400).json({ message: 'Số mã đề phải từ 2 đến 10' });
    }

    let cauHoiSuDung = [];

    // Nếu có danh sách câu hỏi được chọn từ frontend
    if (selectedQuestions && selectedQuestions.length > 0) {
      console.log(`📋 Sử dụng ${selectedQuestions.length} câu hỏi được chọn từ frontend`);
      
      // Lấy thông tin chi tiết các câu hỏi được chọn
      const placeholders = selectedQuestions.map(() => '?').join(',');
      const [danhSachCauHoiChon] = await db.query(`
        SELECT id, content, contentImage, optionA, optionB, optionC, optionD, correctAnswer, hasFormula
        FROM Questions 
        WHERE id IN (${placeholders})
      `, selectedQuestions);
      
      cauHoiSuDung = danhSachCauHoiChon;
    } else {
      // Lấy danh sách câu hỏi từ database theo tiêu chí
      let query = `
        SELECT id, content, contentImage, optionA, optionB, optionC, optionD, correctAnswer, hasFormula
        FROM Questions 
        WHERE subjectId = ? AND grade = ?
      `;
      const params = [subjectId, grade];

      if (chuDe) {
        query += ' AND (content LIKE ? OR content LIKE ?)';
        params.push(`%${chuDe}%`, `%${chuDe.toLowerCase()}%`);
      }

      const [danhSachCauHoi] = await db.query(query, params);
      console.log(`📊 Tìm thấy ${danhSachCauHoi.length} câu hỏi trong database`);
      
      cauHoiSuDung = [...danhSachCauHoi];
    }

    // Nếu không có câu hỏi hoặc thiếu câu hỏi, gọi AI để tạo
    if (cauHoiSuDung.length < soLuong) {
      console.log(`⚠️ Thiếu câu hỏi (cần ${soLuong}, có ${cauHoiSuDung.length}), gọi AI...`);
      
      try {
        const { taoCauHoiBangAI, taoCauHoiFallback } = require('../services/aiService');
        
        // Lấy tên môn học
        const [monHoc] = await db.query('SELECT name FROM Subjects WHERE id = ?', [subjectId]);
        const tenMonHoc = monHoc.length > 0 ? monHoc[0].name : 'Môn học';
        
        let cauHoiAI = [];
        
        try {
          cauHoiAI = await taoCauHoiBangAI({
            monHoc: tenMonHoc,
            chuDe: chuDe || 'Tổng hợp',
            soLuong: soLuong,
            doKho: doKho || 'trungbinh',
            lop: grade
          });
          console.log(`✅ AI tạo thành công ${cauHoiAI.length} câu hỏi`);
        } catch (aiError) {
          console.error('❌ Lỗi AI:', aiError.message);
          
          // Fallback: tạo câu hỏi cơ bản
          if (aiError.message.includes('API_KEY_HET_QUOTA') || aiError.message.includes('JSON')) {
            console.log('🔄 Sử dụng fallback tạo câu hỏi cơ bản...');
            cauHoiAI = await taoCauHoiFallback({
              monHoc: tenMonHoc,
              chuDe: chuDe || 'Tổng hợp',
              soLuong: soLuong,
              doKho: doKho || 'trungbinh',
              lop: grade
            });
          } else {
            throw aiError;
          }
        }

        // Lưu câu hỏi AI vào database
        for (const cauHoi of cauHoiAI) {
          const [result] = await db.query(`
            INSERT INTO Questions (subjectId, grade, content, optionA, optionB, optionC, optionD, correctAnswer, createdBy)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [subjectId, grade, cauHoi.content, cauHoi.optionA, cauHoi.optionB, cauHoi.optionC, cauHoi.optionD, cauHoi.correctAnswer, createdBy]);
          
          cauHoiSuDung.push({
            id: result.insertId,
            content: cauHoi.content,
            contentImage: null,
            optionA: cauHoi.optionA,
            optionB: cauHoi.optionB,
            optionC: cauHoi.optionC,
            optionD: cauHoi.optionD,
            correctAnswer: cauHoi.correctAnswer,
            hasFormula: false
          });
        }

        console.log(`✅ Đã bổ sung ${cauHoiAI.length} câu hỏi từ AI`);
      } catch (aiError) {
        console.error('❌ Lỗi AI hoàn toàn:', aiError.message);
        return res.status(500).json({ 
          message: 'Không thể tạo câu hỏi. Vui lòng thử lại hoặc liên hệ quản trị viên.',
          error: aiError.message 
        });
      }
    }

    // Kiểm tra có đủ câu hỏi không
    if (cauHoiSuDung.length === 0) {
      return res.status(400).json({ 
        message: 'Không tìm thấy câu hỏi nào cho môn học và lớp này. Vui lòng thêm câu hỏi vào ngân hàng câu hỏi trước.' 
      });
    }

    // Random chọn đủ số lượng câu hỏi
    const cauHoiDaChon = fisherYatesShuffle(cauHoiSuDung).slice(0, Math.min(soLuong, cauHoiSuDung.length));
    
    // Tạo đề thi gốc
    const [examResult] = await db.query(`
      INSERT INTO Exams (subjectId, grade, title, description, timeLimit, createdBy)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [subjectId, grade, `Đề thi xáo trộn`, `Đề thi xáo trộn với ${soMaDe} mã đề`, 45, createdBy]);

    const examId = examResult.insertId;

    // Tạo các mã đề (001, 002, 003...)
    const danhSachMaDe = [];
    
    // Lưu trữ các câu hỏi đã tạo để tái sử dụng
    const cauHoiLuuTru = [];
    
    for (let i = 1; i <= soMaDe; i++) {
      // Tạo mã đề với format 001, 002, 003...
      const codeNumber = String(i).padStart(3, '0');
      
      // Xáo trộn thứ tự câu hỏi cho mỗi mã đề
      const cauHoiXaoTron = fisherYatesShuffle([...cauHoiDaChon]);
      
      // Tạo mã đề
      const [codeResult] = await db.query(`
        INSERT INTO ExamCodes (examId, codeNumber, title, description, timeLimit, createdBy)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [examId, codeNumber, `Mã đề ${codeNumber}`, `Mã đề ${codeNumber} của đề thi xáo trộn`, 45, createdBy]);

      const codeId = codeResult.insertId;

      // Thêm câu hỏi vào mã đề (đã xáo trộn thứ tự và đáp án)
      for (let j = 0; j < cauHoiXaoTron.length; j++) {
        const cauHoi = cauHoiXaoTron[j];
        
        // Xáo trộn các phương án trả lời
        const { options, correctAnswer } = xaoTronPhuongAn(
          cauHoi.optionA, cauHoi.optionB, cauHoi.optionC, cauHoi.optionD, cauHoi.correctAnswer
        );

        // Lưu câu hỏi với đáp án đã xáo trộn
        const [questionResult] = await db.query(`
          INSERT INTO Questions (subjectId, grade, content, contentImage, optionA, optionB, optionC, optionD, correctAnswer, hasFormula, createdBy)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [subjectId, grade, cauHoi.content, cauHoi.contentImage, options.A, options.B, options.C, options.D, correctAnswer, cauHoi.hasFormula, createdBy]);

        // Liên kết với mã đề
        await db.query(`
          INSERT INTO ExamCodeQuestions (codeId, questionId, questionOrder) VALUES (?, ?, ?)
        `, [codeId, questionResult.insertId, j + 1]);
        
        // Chỉ lưu trữ câu hỏi lần đầu (cho mã đề đầu tiên)
        if (i === 1) {
          cauHoiLuuTru.push(questionResult.insertId);
        }
      }

      danhSachMaDe.push({
        id: codeId,
        codeNumber: codeNumber,
        title: `Mã đề ${codeNumber}`,
        soLuongCauHoi: cauHoiXaoTron.length
      });
    }

    console.log(`✅ Đã tạo thành công ${soMaDe} mã đề thi xáo trộn`);

    res.json({
      message: 'Tạo đề thi xáo trộn thành công',
      soLuongMaDe: soMaDe,
      danhSachMaDe
    });

  } catch (error) {
    console.error('Lỗi xáo trộn đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Hàm Fisher-Yates Shuffle
function fisherYatesShuffle(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Hàm xáo trộn phương án trả lời
function xaoTronPhuongAn(optionA, optionB, optionC, optionD, correctAnswer) {
  const options = [
    { key: 'A', value: optionA },
    { key: 'B', value: optionB },
    { key: 'C', value: optionC },
    { key: 'D', value: optionD }
  ];

  // Xáo trộn mảng options
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  // Tìm đáp án đúng mới
  const correctIndex = options.findIndex(opt => opt.key === correctAnswer);
  const newCorrectAnswer = String.fromCharCode(65 + correctIndex); // A, B, C, D

  return {
    options: {
      A: options[0].value,
      B: options[1].value,
      C: options[2].value,
      D: options[3].value
    },
    correctAnswer: newCorrectAnswer
  };
}

// Lấy danh sách mã đề của đề thi
router.get('/dethi/:id/made', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;

    // Lấy thông tin đề thi gốc
    const [deThi] = await db.query(`
      SELECT 
        e.*,
        s.name as subjectName,
        u.username as createdByName
      FROM Exams e
      LEFT JOIN Subjects s ON e.subjectId = s.id
      LEFT JOIN Users u ON e.createdBy = u.id
      WHERE e.id = ?
    `, [id]);

    if (deThi.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi' });
    }

    // Lấy danh sách mã đề
    const [maDe] = await db.query(`
      SELECT 
        ec.id,
        ec.codeNumber,
        ec.title,
        ec.description,
        ec.timeLimit,
        ec.createdAt,
        COUNT(ecq.questionId) as soLuongCauHoi
      FROM ExamCodes ec
      LEFT JOIN ExamCodeQuestions ecq ON ec.id = ecq.codeId
      WHERE ec.examId = ?
      GROUP BY ec.id
      ORDER BY ec.codeNumber
    `, [id]);

    res.json({ 
      deThi: deThi[0], 
      maDe 
    });
  } catch (error) {
    console.error('Lỗi lấy danh sách mã đề:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy danh sách học sinh
router.get('/hocsinh', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const [hocSinh] = await db.query(`
      SELECT id, username, email
      FROM Users 
      WHERE role = 'student'
      ORDER BY username
    `);
    
    res.json({ hocSinh });
  } catch (error) {
    console.error('Lỗi lấy danh sách học sinh:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Giao bài cho học sinh
router.post('/giao-bai', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { examId, studentIds, startTime, endTime, timeLimit } = req.body;
    const assignedBy = req.nguoiDung.id;

    // Validation
    if (!examId || !studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ message: 'Vui lòng chọn đề thi và học sinh' });
    }

    if (!startTime || !endTime) {
      return res.status(400).json({ message: 'Vui lòng chọn thời gian bắt đầu và kết thúc' });
    }

    // Kiểm tra đề thi có tồn tại không
    const [exam] = await db.query('SELECT id, title FROM Exams WHERE id = ?', [examId]);
    if (exam.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi' });
    }

    // Kiểm tra học sinh có tồn tại không
    const placeholders = studentIds.map(() => '?').join(',');
    const [students] = await db.query(`
      SELECT id, username FROM Users 
      WHERE id IN (${placeholders}) AND role = 'student'
    `, studentIds);

    if (students.length !== studentIds.length) {
      return res.status(400).json({ message: 'Một số học sinh không tồn tại hoặc không phải học sinh' });
    }

    // Giao bài cho từng học sinh
    const assignments = [];
    for (const studentId of studentIds) {
      try {
        const [result] = await db.query(`
          INSERT INTO Assignments (examId, assignedBy, assignedTo, startTime, endTime, timeLimit)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [examId, assignedBy, studentId, startTime, endTime, timeLimit || 45]);

        assignments.push({
          id: result.insertId,
          examId,
          studentId,
          startTime,
          endTime,
          timeLimit: timeLimit || 45
        });
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          console.log(`Học sinh ${studentId} đã được giao bài này`);
        } else {
          throw error;
        }
      }
    }

    res.json({
      message: `Đã giao bài thành công cho ${assignments.length} học sinh`,
      exam: exam[0],
      assignments
    });

  } catch (error) {
    console.error('Lỗi giao bài:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy danh sách bài tập đã giao
router.get('/bai-tap-da-giao', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const [assignments] = await db.query(`
      SELECT 
        a.id,
        a.startTime,
        a.endTime,
        a.timeLimit,
        a.status,
        a.createdAt,
        e.title as examTitle,
        e.grade,
        s.name as subjectName,
        u.username as studentName,
        u.fullName as studentFullName,
        u.email as studentEmail
      FROM Assignments a
      INNER JOIN Exams e ON a.examId = e.id
      LEFT JOIN Subjects s ON e.subjectId = s.id
      INNER JOIN Users u ON a.assignedTo = u.id
      WHERE a.assignedBy = ?
      ORDER BY a.createdAt DESC
    `, [req.nguoiDung.id]);

    res.json({ assignments });
  } catch (error) {
    console.error('Lỗi lấy danh sách bài tập đã giao:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy chi tiết mã đề
router.get('/made/:id', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;

    // Lấy thông tin mã đề
    const [maDe] = await db.query(`
      SELECT 
        ec.*,
        e.title as examTitle,
        s.name as subjectName,
        u.username as createdByName
      FROM ExamCodes ec
      LEFT JOIN Exams e ON ec.examId = e.id
      LEFT JOIN Subjects s ON e.subjectId = s.id
      LEFT JOIN Users u ON ec.createdBy = u.id
      WHERE ec.id = ?
    `, [id]);

    if (maDe.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy mã đề' });
    }

    // Lấy danh sách câu hỏi của mã đề
    const [cauHoi] = await db.query(`
      SELECT 
        q.id, 
        q.content, 
        q.contentImage,
        q.optionA, 
        q.optionB, 
        q.optionC, 
        q.optionD,
        q.correctAnswer,
        q.hasFormula,
        ecq.questionOrder
      FROM Questions q
      INNER JOIN ExamCodeQuestions ecq ON q.id = ecq.questionId
      WHERE ecq.codeId = ?
      ORDER BY ecq.questionOrder
    `, [id]);

    res.json({ 
      maDe: maDe[0], 
      cauHoi 
    });
  } catch (error) {
    console.error('Lỗi lấy chi tiết mã đề:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy danh sách phiên bản đề thi
router.get('/dethi/:id/phienban', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;

    // Lấy thông tin đề thi gốc
    const [deThi] = await db.query(`
      SELECT 
        e.*,
        s.name as subjectName,
        u.username as createdByName
      FROM Exams e
      LEFT JOIN Subjects s ON e.subjectId = s.id
      LEFT JOIN Users u ON e.createdBy = u.id
      WHERE e.id = ?
    `, [id]);

    if (deThi.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi' });
    }

    // Lấy danh sách phiên bản
    const [phienBan] = await db.query(`
      SELECT 
        ev.id,
        ev.versionNumber,
        ev.title,
        ev.description,
        ev.timeLimit,
        ev.createdAt,
        COUNT(evq.questionId) as soLuongCauHoi
      FROM ExamVersions ev
      LEFT JOIN ExamVersionQuestions evq ON ev.id = evq.versionId
      WHERE ev.originalExamId = ?
      GROUP BY ev.id
      ORDER BY ev.versionNumber
    `, [id]);

    res.json({ 
      deThi: deThi[0], 
      phienBan 
    });
  } catch (error) {
    console.error('Lỗi lấy danh sách phiên bản đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy chi tiết phiên bản đề thi
router.get('/phienban/:id', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;

    // Lấy thông tin phiên bản
    const [phienBan] = await db.query(`
      SELECT 
        ev.*,
        e.title as originalTitle,
        s.name as subjectName,
        u.username as createdByName
      FROM ExamVersions ev
      LEFT JOIN Exams e ON ev.originalExamId = e.id
      LEFT JOIN Subjects s ON e.subjectId = s.id
      LEFT JOIN Users u ON ev.createdBy = u.id
      WHERE ev.id = ?
    `, [id]);

    if (phienBan.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy phiên bản đề thi' });
    }

    // Lấy danh sách câu hỏi của phiên bản
    const [cauHoi] = await db.query(`
      SELECT 
        q.id, 
        q.content, 
        q.contentImage,
        q.optionA, 
        q.optionB, 
        q.optionC, 
        q.optionD,
        q.correctAnswer,
        q.hasFormula,
        evq.questionOrder
      FROM Questions q
      INNER JOIN ExamVersionQuestions evq ON q.id = evq.questionId
      WHERE evq.versionId = ?
      ORDER BY evq.questionOrder
    `, [id]);

    res.json({ 
      phienBan: phienBan[0], 
      cauHoi 
    });
  } catch (error) {
    console.error('Lỗi lấy chi tiết phiên bản đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật đề thi
router.put('/dethi/:id', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;
    const { subjectId, grade, title, description, timeLimit, questionIds } = req.body;

    // Kiểm tra dữ liệu
    if (!subjectId || !grade || !title || !timeLimit) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin đề thi bao gồm lớp' });
    }

    if (!['10', '11', '12'].includes(grade)) {
      return res.status(400).json({ message: 'Lớp phải là 10, 11 hoặc 12' });
    }

    // Cập nhật thông tin đề thi
    const [result] = await db.query(
      'UPDATE Exams SET subjectId = ?, grade = ?, title = ?, description = ?, timeLimit = ? WHERE id = ?',
      [subjectId, grade, title, description, timeLimit, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi' });
    }

    // Nếu có danh sách câu hỏi mới, cập nhật lại
    if (questionIds && Array.isArray(questionIds) && questionIds.length > 0) {
      // Xóa các câu hỏi cũ
      await db.query('DELETE FROM ExamQuestions WHERE examId = ?', [id]);

      // Thêm câu hỏi mới
      const values = questionIds.map(qId => [id, qId]);
      await db.query('INSERT INTO ExamQuestions (examId, questionId) VALUES ?', [values]);
    }

    res.json({ message: 'Cập nhật đề thi thành công' });
  } catch (error) {
    console.error('Lỗi cập nhật đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa đề thi
router.delete('/dethi/:id', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query('DELETE FROM Exams WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi' });
    }

    res.json({ message: 'Xóa đề thi thành công' });
  } catch (error) {
    console.error('Lỗi xóa đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// ===== XEM KẾT QUẢ HỌC SINH =====

// Xem tất cả kết quả
router.get('/ketqua', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { examId } = req.query;
    
    let query = `
      SELECT 
        r.id,
        r.score,
        r.totalQuestions,
        r.correctAnswers,
        r.submitTime,
        u.username as studentName,
        u.email as studentEmail,
        e.title as examTitle,
        s.name as subjectName
      FROM Results r
      INNER JOIN Users u ON r.userId = u.id
      INNER JOIN Exams e ON r.examId = e.id
      LEFT JOIN Subjects s ON e.subjectId = s.id
    `;
    
    const params = [];
    
    if (examId) {
      query += ' WHERE r.examId = ?';
      params.push(examId);
    }
    
    query += ' ORDER BY r.submitTime DESC';
    
    const [danhSachKetQua] = await db.query(query, params);
    res.json({ danhSachKetQua });
  } catch (error) {
    console.error('Lỗi lấy danh sách kết quả:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Thống kê kết quả theo đề thi
router.get('/thongke/:examId', xacThucToken, kiemTraGiaoVien, async (req, res) => {
  try {
    const { examId } = req.params;

    const [thongKe] = await db.query(`
      SELECT 
        COUNT(*) as soLuotThi,
        AVG(score) as diemTrungBinh,
        MAX(score) as diemCaoNhat,
        MIN(score) as diemThapNhat
      FROM Results
      WHERE examId = ?
    `, [examId]);

    res.json({ thongKe: thongKe[0] });
  } catch (error) {
    console.error('Lỗi lấy thống kê:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;

