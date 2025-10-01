import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { layLichSuThiAPI } from '../../utils/api';
import { dangXuat } from '../../utils/auth';
import './HocSinh.css';

function LichSuThi() {
  const navigate = useNavigate();
  const [lichSuThi, setLichSuThi] = useState([]);
  const [dangTai, setDangTai] = useState(true);

  useEffect(() => {
    taiLichSuThi();
  }, []);

  const taiLichSuThi = async () => {
    try {
      setDangTai(true);
      const response = await layLichSuThiAPI();
      setLichSuThi(response.data.lichSuThi);
    } catch (error) {
      console.error('Lỗi tải lịch sử:', error);
    } finally {
      setDangTai(false);
    }
  };

  const dinhDangNgayGio = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
  };

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>Lịch Sử Thi</h1>
          <p className="subtitle">Xem lại các kết quả thi của bạn</p>
        </div>
        <div>
          <button className="btn btn-secondary mr-2" onClick={() => navigate('/hocsinh/dashboard')}>
            Về trang chủ
          </button>
          <button className="btn btn-danger" onClick={dangXuat}>
            Đăng xuất
          </button>
        </div>
      </div>

      {dangTai ? (
        <div className="loading">Đang tải lịch sử thi...</div>
      ) : (
        <div className="card">
          {lichSuThi.length === 0 ? (
            <p className="text-center">Bạn chưa tham gia bài thi nào</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Đề thi</th>
                  <th>Môn học</th>
                  <th>Điểm số</th>
                  <th>Số câu đúng</th>
                  <th>Thời gian nộp</th>
                </tr>
              </thead>
              <tbody>
                {lichSuThi.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td>{item.examTitle}</td>
                    <td>{item.subjectName}</td>
                    <td>
                      <span className={`score-badge ${item.score >= 5 ? 'score-pass' : 'score-fail'}`}>
                        {item.score} điểm
                      </span>
                    </td>
                    <td>{item.correctAnswers}/{item.totalQuestions}</td>
                    <td>{dinhDangNgayGio(item.submitTime)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

export default LichSuThi;

