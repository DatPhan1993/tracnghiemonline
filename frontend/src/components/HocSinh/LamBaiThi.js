import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { layChiTietDeThiAPI, nopBaiThiAPI } from '../../utils/api';
import MathContent from '../MathContent';
import './HocSinh.css';

function LamBaiThi() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [deThi, setDeThi] = useState(null);
  const [cauHoi, setCauHoi] = useState([]);
  const [dapAn, setDapAn] = useState({});
  const [thoiGianConLai, setThoiGianConLai] = useState(0);
  const [dangTai, setDangTai] = useState(true);
  const [dangNopBai, setDangNopBai] = useState(false);
  const [ketQua, setKetQua] = useState(null);

  useEffect(() => {
    taiChiTietDeThi();
  }, [examId]);

  useEffect(() => {
    if (thoiGianConLai > 0 && !ketQua) {
      const timer = setTimeout(() => {
        setThoiGianConLai(thoiGianConLai - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (thoiGianConLai === 0 && deThi && !ketQua) {
      xuLyNopBai();
    }
  }, [thoiGianConLai]);

  const taiChiTietDeThi = async () => {
    try {
      setDangTai(true);
      const response = await layChiTietDeThiAPI(examId);
      setDeThi(response.data.deThi);
      setCauHoi(response.data.cauHoi);
      setThoiGianConLai(response.data.deThi.timeLimit * 60); // Chuyển phút sang giây
    } catch (error) {
      alert('Không thể tải đề thi');
      navigate('/hocsinh/dashboard');
    } finally {
      setDangTai(false);
    }
  };

  const chonDapAn = (questionId, answer) => {
    setDapAn({
      ...dapAn,
      [questionId]: answer
    });
  };

  const xuLyNopBai = async () => {
    if (dangNopBai) return;

    const xacNhan = window.confirm('Bạn có chắc chắn muốn nộp bài?');
    if (!xacNhan && thoiGianConLai > 0) return;

    setDangNopBai(true);

    try {
      // Chuyển đổi đáp án sang format API
      const danhSachDapAn = Object.keys(dapAn).map(questionId => ({
        questionId: parseInt(questionId),
        answer: dapAn[questionId]
      }));

      const response = await nopBaiThiAPI({
        examId: parseInt(examId),
        dapAn: danhSachDapAn
      });

      setKetQua(response.data.ketQua);
    } catch (error) {
      alert('Có lỗi khi nộp bài: ' + (error.response?.data?.message || 'Lỗi không xác định'));
    } finally {
      setDangNopBai(false);
    }
  };

  const dinhDangThoiGian = (giay) => {
    const phut = Math.floor(giay / 60);
    const giayConLai = giay % 60;
    return `${phut.toString().padStart(2, '0')}:${giayConLai.toString().padStart(2, '0')}`;
  };

  if (dangTai) {
    return <div className="loading">Đang tải đề thi...</div>;
  }

  if (ketQua) {
    return (
      <div className="container">
        <div className="card result-card">
          <h1 className="text-center mb-3">Kết Quả Bài Thi</h1>
          <div className="result-info">
            <h2 className="result-score">{ketQua.diem} điểm</h2>
            <p className="result-detail">
              Đúng {ketQua.soCauDung}/{ketQua.tongSoCau} câu
            </p>
          </div>
          <div className="result-actions">
            <button className="btn btn-primary" onClick={() => navigate('/hocsinh/dashboard')}>
              Về trang chủ
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/hocsinh/lichsu')}>
              Xem lịch sử thi
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="exam-header">
        <div>
          <h1>{deThi?.title}</h1>
          <p>Lớp {deThi?.grade} - {deThi?.subjectName} - {cauHoi.length} câu hỏi</p>
        </div>
        <div className="timer-container">
          <div className={`timer ${thoiGianConLai < 60 ? 'timer-warning' : ''}`}>
            ⏱ {dinhDangThoiGian(thoiGianConLai)}
          </div>
        </div>
      </div>

      <div className="questions-container">
        {cauHoi.map((ch, index) => (
          <div key={ch.id} className="question-card">
            {ch.hasFormula ? (
              <MathContent content={`<h3 class="question-title">Câu ${index + 1}: ${ch.content}</h3>`} />
            ) : (
              <h3 className="question-title">
                Câu {index + 1}: {ch.content}
              </h3>
            )}
            
            {ch.contentImage && (
              <div className="question-image-container">
                <img src={`http://localhost:5001${ch.contentImage}`} alt="Hình câu hỏi" className="question-image" />
              </div>
            )}
            
            <div className="options-container">
              {['A', 'B', 'C', 'D'].map((option) => {
                const optContent = ch[`option${option}`];
                const isImage = optContent && optContent.startsWith('IMG:');
                
                return (
                  <div
                    key={option}
                    className={`option-item ${dapAn[ch.id] === option ? 'option-selected' : ''}`}
                    onClick={() => chonDapAn(ch.id, option)}
                  >
                    <input
                      type="radio"
                      name={`question-${ch.id}`}
                      value={option}
                      checked={dapAn[ch.id] === option}
                      onChange={() => {}}
                    />
                    {isImage ? (
                      <label style={{display: 'flex', alignItems: 'center'}}>
                        <span className="option-label">{option}.</span>
                        <img src={`http://localhost:5001${optContent.replace('IMG:', '')}`} alt={`Đáp án ${option}`} style={{maxHeight: '50px', marginLeft: '10px'}} />
                      </label>
                    ) : ch.hasFormula ? (
                      <MathContent content={`<label><span class="option-label">${option}.</span> ${optContent}</label>`} />
                    ) : (
                      <label>
                        <span className="option-label">{option}.</span>
                        {optContent}
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="submit-container">
        <button 
          className="btn btn-success btn-lg"
          onClick={xuLyNopBai}
          disabled={dangNopBai}
        >
          {dangNopBai ? 'Đang nộp bài...' : 'Nộp bài'}
        </button>
      </div>
    </div>
  );
}

export default LamBaiThi;

