const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { xacThucToken, kiemTraHocSinh } = require('../middleware/auth');

// Lấy danh sách tất cả đề thi
router.get('/dethi', xacThucToken, async (req, res) => {
  try {
    const { grade } = req.query;
    
    let query = `
      SELECT 
        e.id, 
        e.title,
        e.grade,
        e.description, 
        e.timeLimit, 
        s.name as subjectName,
        u.username as createdByName,
        CASE 
          WHEN COUNT(DISTINCT ec.id) > 0 THEN 
            (SELECT COUNT(*) FROM ExamCodeQuestions ecq 
             INNER JOIN ExamCodes ec2 ON ecq.codeId = ec2.id 
             WHERE ec2.examId = e.id AND ec2.codeNumber = '001')
          ELSE COUNT(DISTINCT eq.questionId)
        END as soLuongCauHoi
      FROM Exams e
      LEFT JOIN Subjects s ON e.subjectId = s.id
      LEFT JOIN Users u ON e.createdBy = u.id
      LEFT JOIN ExamQuestions eq ON e.id = eq.examId
      LEFT JOIN ExamCodes ec ON e.id = ec.examId
    `;
    
    const params = [];
    
    if (grade) {
      query += ' WHERE e.grade = ?';
      params.push(grade);
    }
    
    query += ' GROUP BY e.id ORDER BY e.grade, e.createdAt DESC';
    
    const [danhSachDeThi] = await db.query(query, params);

    res.json({ danhSachDeThi });
  } catch (error) {
    console.error('Lỗi lấy danh sách đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy chi tiết đề thi và câu hỏi
router.get('/dethi/:id', xacThucToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Lấy thông tin đề thi
    const [deThi] = await db.query(`
      SELECT 
        e.id, 
        e.title,
        e.grade,
        e.description, 
        e.timeLimit, 
        s.name as subjectName
      FROM Exams e
      LEFT JOIN Subjects s ON e.subjectId = s.id
      WHERE e.id = ?
    `, [id]);

    if (deThi.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi' });
    }

    // Kiểm tra xem đề thi có mã đề không
    const [hasCodes] = await db.query(`
      SELECT COUNT(*) as count FROM ExamCodes WHERE examId = ?
    `, [id]);

    let cauHoi = [];
    
    if (hasCodes[0].count > 0) {
      // Đề thi có mã đề - lấy câu hỏi từ mã đề đầu tiên
      const [firstCode] = await db.query(`
        SELECT id FROM ExamCodes WHERE examId = ? ORDER BY codeNumber LIMIT 1
      `, [id]);
      
      if (firstCode.length > 0) {
        [cauHoi] = await db.query(`
          SELECT 
            q.id, 
            q.content,
            q.contentImage,
            q.optionA, 
            q.optionB, 
            q.optionC, 
            q.optionD,
            q.hasFormula
          FROM Questions q
          INNER JOIN ExamCodeQuestions ecq ON q.id = ecq.questionId
          WHERE ecq.codeId = ?
          ORDER BY ecq.questionOrder
        `, [firstCode[0].id]);
      }
    } else {
      // Đề thi thường - lấy câu hỏi từ ExamQuestions
      [cauHoi] = await db.query(`
        SELECT 
          q.id, 
          q.content,
          q.contentImage,
          q.optionA, 
          q.optionB, 
          q.optionC, 
          q.optionD,
          q.hasFormula
        FROM Questions q
        INNER JOIN ExamQuestions eq ON q.id = eq.questionId
        WHERE eq.examId = ?
        ORDER BY q.id
      `, [id]);
    }

    res.json({ 
      deThi: deThi[0], 
      cauHoi 
    });
  } catch (error) {
    console.error('Lỗi lấy chi tiết đề thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Nộp bài thi
router.post('/nopbai', xacThucToken, async (req, res) => {
  try {
    const { examId, dapAn } = req.body;
    const userId = req.nguoiDung.id;

    if (!examId || !dapAn || !Array.isArray(dapAn)) {
      return res.status(400).json({ message: 'Dữ liệu không hợp lệ' });
    }

    // Kiểm tra xem đề thi có mã đề không
    const [hasCodes] = await db.query(`
      SELECT COUNT(*) as count FROM ExamCodes WHERE examId = ?
    `, [examId]);

    let cauHoi = [];
    
    if (hasCodes[0].count > 0) {
      // Đề thi có mã đề - lấy câu hỏi từ mã đề đầu tiên
      const [firstCode] = await db.query(`
        SELECT id FROM ExamCodes WHERE examId = ? ORDER BY codeNumber LIMIT 1
      `, [examId]);
      
      if (firstCode.length > 0) {
        [cauHoi] = await db.query(`
          SELECT q.id, q.correctAnswer
          FROM Questions q
          INNER JOIN ExamCodeQuestions ecq ON q.id = ecq.questionId
          WHERE ecq.codeId = ?
          ORDER BY ecq.questionOrder
        `, [firstCode[0].id]);
      }
    } else {
      // Đề thi thường - lấy câu hỏi từ ExamQuestions
      [cauHoi] = await db.query(`
        SELECT q.id, q.correctAnswer
        FROM Questions q
        INNER JOIN ExamQuestions eq ON q.id = eq.questionId
        WHERE eq.examId = ?
      `, [examId]);
    }

    // Kiểm tra có câu hỏi không
    if (cauHoi.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy câu hỏi cho đề thi này' });
    }

    // Tính điểm
    let soCauDung = 0;
    const tongSoCau = cauHoi.length;

    cauHoi.forEach(ch => {
      const dapAnHocSinh = dapAn.find(da => da.questionId === ch.id);
      if (dapAnHocSinh && dapAnHocSinh.answer === ch.correctAnswer) {
        soCauDung++;
      }
    });

    // Tính điểm với validation
    let diem = 0;
    if (tongSoCau > 0) {
      diem = Math.round((soCauDung / tongSoCau) * 10 * 10) / 10;
    }
    
    // Đảm bảo diem là số hợp lệ
    if (isNaN(diem) || !isFinite(diem)) {
      diem = 0;
    }

    // Lưu kết quả
    await db.query(
      'INSERT INTO Results (userId, examId, score, totalQuestions, correctAnswers) VALUES (?, ?, ?, ?, ?)',
      [userId, examId, diem, tongSoCau, soCauDung]
    );

    // Cập nhật trạng thái bài tập thành completed nếu đây là bài tập được giao
    await db.query(`
      UPDATE Assignments 
      SET status = 'completed' 
      WHERE assignedTo = ? AND examId = ? AND status = 'in_progress'
    `, [userId, examId]);

    res.json({
      message: 'Nộp bài thành công',
      ketQua: {
        soCauDung,
        tongSoCau,
        diem
      }
    });

  } catch (error) {
    console.error('Lỗi nộp bài:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy danh sách bài tập được giao
router.get('/bai-tap', xacThucToken, async (req, res) => {
  try {
    const userId = req.nguoiDung.id;
    const now = new Date();

    // Cập nhật trạng thái bài tập hết hạn
    await db.query(`
      UPDATE Assignments 
      SET status = 'expired' 
      WHERE assignedTo = ? AND endTime < ? AND status IN ('assigned', 'in_progress')
    `, [userId, now]);

    // Lấy danh sách bài tập
    const [baiTap] = await db.query(`
      SELECT 
        a.id,
        a.examId,
        a.startTime,
        a.endTime,
        a.timeLimit,
        a.status,
        a.createdAt,
        e.title as examTitle,
        e.grade,
        e.description,
        s.name as subjectName,
        u.username as teacherName
      FROM Assignments a
      INNER JOIN Exams e ON a.examId = e.id
      LEFT JOIN Subjects s ON e.subjectId = s.id
      INNER JOIN Users u ON a.assignedBy = u.id
      WHERE a.assignedTo = ?
      ORDER BY a.startTime ASC
    `, [userId]);

    // Phân loại bài tập theo trạng thái
    const baiTapChuaLam = baiTap.filter(bt => bt.status === 'assigned' && new Date(bt.startTime) <= now && new Date(bt.endTime) > now);
    const baiTapDangLam = baiTap.filter(bt => bt.status === 'in_progress');
    const baiTapHoanThanh = baiTap.filter(bt => bt.status === 'completed');
    const baiTapHetHan = baiTap.filter(bt => bt.status === 'expired');

    res.json({ 
      baiTapChuaLam,
      baiTapDangLam,
      baiTapHoanThanh,
      baiTapHetHan,
      tongSo: baiTap.length
    });
  } catch (error) {
    console.error('Lỗi lấy danh sách bài tập:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Bắt đầu làm bài tập
router.post('/bat-dau-lam-bai', xacThucToken, async (req, res) => {
  try {
    const { assignmentId } = req.body;
    const userId = req.nguoiDung.id;

    if (!assignmentId) {
      return res.status(400).json({ message: 'Vui lòng chọn bài tập' });
    }

    // Kiểm tra bài tập có tồn tại và thuộc về học sinh này không
    const [assignment] = await db.query(`
      SELECT a.*, e.title as examTitle, e.grade, s.name as subjectName
      FROM Assignments a
      INNER JOIN Exams e ON a.examId = e.id
      LEFT JOIN Subjects s ON e.subjectId = s.id
      WHERE a.id = ? AND a.assignedTo = ?
    `, [assignmentId, userId]);

    if (assignment.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy bài tập' });
    }

    const assignmentData = assignment[0];
    const now = new Date();
    const startTime = new Date(assignmentData.startTime);
    const endTime = new Date(assignmentData.endTime);

    // Kiểm tra thời gian
    if (now < startTime) {
      return res.status(400).json({ 
        message: `Bài tập chưa đến thời gian làm. Thời gian bắt đầu: ${startTime.toLocaleString('vi-VN')}` 
      });
    }

    if (now > endTime) {
      return res.status(400).json({ 
        message: `Bài tập đã hết hạn. Thời gian kết thúc: ${endTime.toLocaleString('vi-VN')}` 
      });
    }

    // Cập nhật trạng thái thành in_progress
    await db.query(`
      UPDATE Assignments 
      SET status = 'in_progress' 
      WHERE id = ? AND assignedTo = ?
    `, [assignmentId, userId]);

    res.json({
      message: 'Bắt đầu làm bài thành công',
      assignment: assignmentData,
      timeRemaining: Math.max(0, endTime - now) // Thời gian còn lại (ms)
    });

  } catch (error) {
    console.error('Lỗi bắt đầu làm bài:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Lấy thống kê cá nhân của học sinh
router.get('/thongke', xacThucToken, async (req, res) => {
  try {
    const userId = req.nguoiDung.id;

    // Lấy tổng quan thống kê
    const [tongQuan] = await db.query(`
      SELECT 
        COUNT(*) as tongSoBaiThi,
        SUM(CASE WHEN score >= 5 THEN 1 ELSE 0 END) as soBaiDau,
        SUM(CASE WHEN score < 5 THEN 1 ELSE 0 END) as soBaiTruot,
        ROUND(AVG(score), 2) as diemTrungBinh,
        MAX(score) as diemCaoNhat,
        MIN(score) as diemThapNhat,
        SUM(totalQuestions) as tongSoCauHoi,
        SUM(correctAnswers) as tongSoCauDung
      FROM Results 
      WHERE userId = ?
    `, [userId]);

    // Lấy thống kê theo môn học
    const [thongKeMonHoc] = await db.query(`
      SELECT 
        s.name as monHoc,
        s.id as subjectId,
        COUNT(*) as soLuotThi,
        ROUND(AVG(r.score), 2) as diemTrungBinh,
        MAX(r.score) as diemCaoNhat,
        MIN(r.score) as diemThapNhat,
        SUM(CASE WHEN r.score >= 5 THEN 1 ELSE 0 END) as soBaiDau,
        SUM(CASE WHEN r.score < 5 THEN 1 ELSE 0 END) as soBaiTruot
      FROM Results r
      INNER JOIN Exams e ON r.examId = e.id
      INNER JOIN Subjects s ON e.subjectId = s.id
      WHERE r.userId = ?
      GROUP BY s.id, s.name
      ORDER BY soLuotThi DESC
    `, [userId]);

    // Lấy thống kê theo tháng (6 tháng gần nhất)
    const [thongKeThang] = await db.query(`
      SELECT 
        DATE_FORMAT(r.submitTime, '%Y-%m') as thang,
        COUNT(*) as soLuotThi,
        ROUND(AVG(r.score), 2) as diemTrungBinh,
        MAX(r.score) as diemCaoNhat
      FROM Results r
      WHERE r.userId = ? 
        AND r.submitTime >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(r.submitTime, '%Y-%m')
      ORDER BY thang DESC
    `, [userId]);

    // Lấy bài thi gần đây nhất
    const [baiThiGanDay] = await db.query(`
      SELECT 
        r.*,
        e.title as examTitle,
        e.grade,
        s.name as subjectName
      FROM Results r
      INNER JOIN Exams e ON r.examId = e.id
      INNER JOIN Subjects s ON e.subjectId = s.id
      WHERE r.userId = ?
      ORDER BY r.submitTime DESC
      LIMIT 5
    `, [userId]);

    // Lấy thống kê bài tập được giao
    const [thongKeBaiTap] = await db.query(`
      SELECT 
        COUNT(*) as tongSoBaiTap,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as daHoanThanh,
        SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) as daHetHan,
        SUM(CASE WHEN status IN ('assigned', 'in_progress') THEN 1 ELSE 0 END) as dangLam
      FROM Assignments 
      WHERE assignedTo = ?
    `, [userId]);

    // Tính phần trăm đúng
    let phanTramDung = 0;
    if (tongQuan[0].tongSoCauHoi > 0) {
      phanTramDung = Math.round((tongQuan[0].tongSoCauDung / tongQuan[0].tongSoCauHoi) * 100 * 10) / 10;
    }

    res.json({
      tongQuan: {
        ...tongQuan[0],
        phanTramDung,
        phanTramDau: tongQuan[0].tongSoBaiThi > 0 ? Math.round((tongQuan[0].soBaiDau / tongQuan[0].tongSoBaiThi) * 100 * 10) / 10 : 0
      },
      thongKeMonHoc,
      thongKeThang,
      baiThiGanDay,
      thongKeBaiTap: thongKeBaiTap[0] || {
        tongSoBaiTap: 0,
        daHoanThanh: 0,
        daHetHan: 0,
        dangLam: 0
      }
    });

  } catch (error) {
    console.error('Lỗi lấy thống kê cá nhân:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xem lịch sử thi của học sinh
router.get('/ketqua', xacThucToken, async (req, res) => {
  try {
    const userId = req.nguoiDung.id;

    const [lichSuThi] = await db.query(`
      SELECT 
        r.id,
        r.score,
        r.totalQuestions,
        r.correctAnswers,
        r.submitTime,
        e.title as examTitle,
        s.name as subjectName
      FROM Results r
      INNER JOIN Exams e ON r.examId = e.id
      LEFT JOIN Subjects s ON e.subjectId = s.id
      WHERE r.userId = ?
      ORDER BY r.submitTime DESC
    `, [userId]);

    res.json({ lichSuThi });
  } catch (error) {
    console.error('Lỗi lấy lịch sử thi:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;

