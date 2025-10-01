import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { layDanhSachKetQuaAPI, layDanhSachDeThiGVAPI, layThongKeDeThiAPI } from '../../utils/api';
import { dangXuat } from '../../utils/auth';
import './GiaoVien.css';

function XemKetQua() {
  const navigate = useNavigate();
  const [danhSachKetQua, setDanhSachKetQua] = useState([]);
  const [danhSachDeThi, setDanhSachDeThi] = useState([]);
  const [deThiLoc, setDeThiLoc] = useState('');
  const [thongKe, setThongKe] = useState(null);
  const [dangTai, setDangTai] = useState(true);
  const [hienThiFormGiaoBai, setHienThiFormGiaoBai] = useState(false);
  const [danhSachHocSinh, setDanhSachHocSinh] = useState([]);
  const [formGiaoBai, setFormGiaoBai] = useState({
    examId: '',
    studentIds: [],
    startTime: '',
    endTime: '',
    timeLimit: 45
  });
  const [dangGiaoBai, setDangGiaoBai] = useState(false);

  useEffect(() => {
    taiDanhSachDeThi();
    taiDanhSachHocSinh();
  }, []);

  useEffect(() => {
    taiDanhSachKetQua();
    if (deThiLoc) {
      taiThongKe();
    }
  }, [deThiLoc]);

  const taiDanhSachDeThi = async () => {
    try {
      const response = await layDanhSachDeThiGVAPI();
      setDanhSachDeThi(response.data.danhSachDeThi);
    } catch (error) {
      console.error('Lỗi tải đề thi:', error);
    }
  };

  const taiDanhSachKetQua = async () => {
    try {
      setDangTai(true);
      const response = await layDanhSachKetQuaAPI(deThiLoc);
      setDanhSachKetQua(response.data.danhSachKetQua);
    } catch (error) {
      console.error('Lỗi tải kết quả:', error);
    } finally {
      setDangTai(false);
    }
  };

  const taiThongKe = async () => {
    try {
      const response = await layThongKeDeThiAPI(deThiLoc);
      setThongKe(response.data.thongKe);
    } catch (error) {
      console.error('Lỗi tải thống kê:', error);
    }
  };

  const taiDanhSachHocSinh = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/giaovien/hocsinh', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Không thể tải danh sách học sinh');
      }
      
      const result = await response.json();
      setDanhSachHocSinh(result.hocSinh || []);
    } catch (error) {
      console.error('Lỗi tải học sinh:', error);
    }
  };

  const moFormGiaoBai = () => {
    setHienThiFormGiaoBai(true);
    setFormGiaoBai({
      examId: '',
      studentIds: [],
      startTime: '',
      endTime: '',
      timeLimit: 45
    });
  };

  const dongFormGiaoBai = () => {
    setHienThiFormGiaoBai(false);
  };

  const xuLyThayDoiInputGiaoBai = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (type === 'checkbox') {
      const studentId = parseInt(value);
      let newStudentIds = [...formGiaoBai.studentIds];
      
      if (checked) {
        newStudentIds.push(studentId);
      } else {
        newStudentIds = newStudentIds.filter(id => id !== studentId);
      }
      
      setFormGiaoBai({
        ...formGiaoBai,
        studentIds: newStudentIds
      });
    } else {
      setFormGiaoBai({
        ...formGiaoBai,
        [name]: value
      });
    }
  };

  const xuLyGiaoBai = async () => {
    if (!formGiaoBai.examId || formGiaoBai.studentIds.length === 0 || !formGiaoBai.startTime || !formGiaoBai.endTime) {
      alert('Vui lòng điền đầy đủ thông tin');
      return;
    }

    const startTime = new Date(formGiaoBai.startTime);
    const endTime = new Date(formGiaoBai.endTime);
    
    if (startTime >= endTime) {
      alert('Thời gian kết thúc phải sau thời gian bắt đầu');
      return;
    }

    setDangGiaoBai(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/giaovien/giao-bai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formGiaoBai)
      });

      const result = await response.json();

      if (response.ok) {
        alert(`Đã giao bài thành công cho ${result.assignments.length} học sinh!`);
        dongFormGiaoBai();
      } else {
        alert(result.message || 'Có lỗi xảy ra khi giao bài');
      }
    } catch (error) {
      console.error('Lỗi giao bài:', error);
      alert('Có lỗi xảy ra khi giao bài');
    } finally {
      setDangGiaoBai(false);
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
          <h1>Xem Kết Quả Học Sinh</h1>
          <p className="subtitle">Theo dõi điểm số và thống kê</p>
        </div>
        <div>
          <button className="btn btn-success mr-2" onClick={moFormGiaoBai}>
            📝 Giao bài
          </button>
          <button className="btn btn-secondary mr-2" onClick={() => navigate('/giaovien/dashboard')}>
            Về trang chủ
          </button>
          <button className="btn btn-danger" onClick={dangXuat}>
            Đăng xuất
          </button>
        </div>
      </div>

      <div className="card">
        <div className="filter-group">
          <label>Lọc theo đề thi:</label>
          <select 
            className="form-control" 
            value={deThiLoc} 
            onChange={(e) => setDeThiLoc(e.target.value)}
            style={{ width: '300px' }}
          >
            <option value="">Tất cả đề thi</option>
            {danhSachDeThi.map(dt => (
              <option key={dt.id} value={dt.id}>{dt.title}</option>
            ))}
          </select>
        </div>

        {deThiLoc && thongKe && (
          <div className="statistics-container">
            <div className="stat-card">
              <div className="stat-value">{thongKe.soLuotThi}</div>
              <div className="stat-label">Lượt thi</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{parseFloat(thongKe.diemTrungBinh).toFixed(2)}</div>
              <div className="stat-label">Điểm TB</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{thongKe.diemCaoNhat}</div>
              <div className="stat-label">Điểm cao nhất</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{thongKe.diemThapNhat}</div>
              <div className="stat-label">Điểm thấp nhất</div>
            </div>
          </div>
        )}

        {dangTai ? (
          <div className="loading">Đang tải kết quả...</div>
        ) : (
          <>
            {danhSachKetQua.length === 0 ? (
              <p className="text-center mt-3">Chưa có học sinh nào tham gia thi</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>STT</th>
                    <th>Tên học sinh</th>
                    <th>Email</th>
                    <th>Đề thi</th>
                    <th>Môn học</th>
                    <th>Số câu đúng</th>
                    <th>Điểm số</th>
                    <th>Thời gian nộp</th>
                  </tr>
                </thead>
                <tbody>
                  {danhSachKetQua.map((kq, index) => (
                    <tr key={kq.id}>
                      <td>{index + 1}</td>
                      <td>{kq.studentName}</td>
                      <td>{kq.studentEmail}</td>
                      <td>{kq.examTitle}</td>
                      <td>{kq.subjectName}</td>
                      <td>{kq.correctAnswers}/{kq.totalQuestions}</td>
                      <td>
                        <span className={`score-badge ${kq.score >= 5 ? 'score-pass' : 'score-fail'}`}>
                          {kq.score}
                        </span>
                      </td>
                      <td>{dinhDangNgayGio(kq.submitTime)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>

      {/* Modal giao bài */}
      {hienThiFormGiaoBai && (
        <div className="modal-overlay" onClick={dongFormGiaoBai}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📝 Giao bài cho học sinh</h3>
              <button className="close-btn" onClick={dongFormGiaoBai}>×</button>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); xuLyGiaoBai(); }}>
              <div className="form-group">
                <label>Chọn đề thi *</label>
                <select
                  name="examId"
                  className="form-control"
                  value={formGiaoBai.examId}
                  onChange={xuLyThayDoiInputGiaoBai}
                  required
                >
                  <option value="">Chọn đề thi</option>
                  {danhSachDeThi.map(dt => (
                    <option key={dt.id} value={dt.id}>
                      {dt.title} - {dt.subjectName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Chọn học sinh *</label>
                
                {/* Nút chọn tất cả/bỏ chọn tất cả */}
                <div style={{marginBottom: '10px'}}>
                  <button 
                    type="button" 
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => {
                      if (formGiaoBai.studentIds.length === danhSachHocSinh.length) {
                        setFormGiaoBai({...formGiaoBai, studentIds: []});
                      } else {
                        setFormGiaoBai({...formGiaoBai, studentIds: danhSachHocSinh.map(hs => hs.id)});
                      }
                    }}
                    style={{marginRight: '10px'}}
                  >
                    {formGiaoBai.studentIds.length === danhSachHocSinh.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                  </button>
                  <span className="text-muted">
                    Đã chọn: {formGiaoBai.studentIds.length}/{danhSachHocSinh.length} học sinh
                  </span>
                </div>

                {/* Danh sách học sinh */}
                <div style={{maxHeight: '200px', overflow: 'auto', border: '1px solid #ddd', padding: '10px', borderRadius: '4px'}}>
                  {danhSachHocSinh.length === 0 ? (
                    <p className="text-center text-muted">Không có học sinh nào</p>
                  ) : (
                    danhSachHocSinh.map(hs => (
                      <div key={hs.id} style={{
                        display: 'flex', 
                        alignItems: 'center', 
                        marginBottom: '8px',
                        padding: '5px',
                        borderRadius: '4px',
                        backgroundColor: formGiaoBai.studentIds.includes(hs.id) ? '#e8f5e8' : 'transparent'
                      }}>
                        <input
                          type="checkbox"
                          id={`student-${hs.id}`}
                          value={hs.id}
                          checked={formGiaoBai.studentIds.includes(hs.id)}
                          onChange={xuLyThayDoiInputGiaoBai}
                          style={{marginRight: '8px'}}
                        />
                        <label htmlFor={`student-${hs.id}`} style={{margin: 0, cursor: 'pointer', flex: 1}}>
                          <strong>{hs.username}</strong>
                          {hs.email !== hs.username && <span className="text-muted"> ({hs.email})</span>}
                        </label>
                      </div>
                    ))
                  )}
                </div>
                
                {formGiaoBai.studentIds.length === 0 && (
                  <p className="text-danger mt-2">
                    ⚠️ Vui lòng chọn ít nhất một học sinh
                  </p>
                )}
              </div>

              <div className="form-group">
                <label>Thời gian bắt đầu *</label>
                <input
                  type="datetime-local"
                  name="startTime"
                  className="form-control"
                  value={formGiaoBai.startTime}
                  onChange={xuLyThayDoiInputGiaoBai}
                  required
                />
              </div>

              <div className="form-group">
                <label>Thời gian kết thúc *</label>
                <input
                  type="datetime-local"
                  name="endTime"
                  className="form-control"
                  value={formGiaoBai.endTime}
                  onChange={xuLyThayDoiInputGiaoBai}
                  required
                />
              </div>

              <div className="form-group">
                <label>Thời gian làm bài (phút)</label>
                <input
                  type="number"
                  name="timeLimit"
                  className="form-control"
                  value={formGiaoBai.timeLimit}
                  onChange={xuLyThayDoiInputGiaoBai}
                  min="15"
                  max="180"
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={dongFormGiaoBai}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-success" disabled={dangGiaoBai}>
                  {dangGiaoBai ? 'Đang giao bài...' : 'Giao bài'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default XemKetQua;

