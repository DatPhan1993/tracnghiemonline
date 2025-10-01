import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  layDanhSachDeThiGVAPI,
  layDanhSachMonHocAPI,
  layDanhSachCauHoiAPI,
  taoDeThiAPI,
  xoaDeThiAPI
} from '../../utils/api';
import { dangXuat } from '../../utils/auth';
import MathContent from '../MathContent';
import './GiaoVien.css';

function QuanLyDeThi() {
  const navigate = useNavigate();
  const [danhSachDeThi, setDanhSachDeThi] = useState([]);
  const [danhSachMonHoc, setDanhSachMonHoc] = useState([]);
  const [danhSachCauHoi, setDanhSachCauHoi] = useState([]);
  const [dangTai, setDangTai] = useState(true);
  const [hienThiForm, setHienThiForm] = useState(false);
  const [hienThiFormXaoTron, setHienThiFormXaoTron] = useState(false);
  const [formData, setFormData] = useState({
    subjectId: '',
    grade: '',
    title: '',
    description: '',
    timeLimit: 45
  });
  const [formXaoTron, setFormXaoTron] = useState({
    subjectId: '',
    grade: '',
    chuDe: '',
    soLuong: 10,
    doKho: 'trungbinh',
    soMaDe: 3
  });
  const [cauHoiDaChon, setCauHoiDaChon] = useState([]);
  const [dangXaoTron, setDangXaoTron] = useState(false);
  const [hienThiChonCauHoi, setHienThiChonCauHoi] = useState(false);
  const [danhSachCauHoiNganHang, setDanhSachCauHoiNganHang] = useState([]);
  const [dangTaiCauHoi, setDangTaiCauHoi] = useState(false);

  useEffect(() => {
    taiDanhSachDeThi();
    taiDanhSachMonHoc();
  }, []);

  const taiDanhSachDeThi = async () => {
    try {
      setDangTai(true);
      const response = await layDanhSachDeThiGVAPI();
      setDanhSachDeThi(response.data.danhSachDeThi);
    } catch (error) {
      console.error('Lỗi tải đề thi:', error);
    } finally {
      setDangTai(false);
    }
  };

  const taiDanhSachMonHoc = async () => {
    try {
      const response = await layDanhSachMonHocAPI();
      setDanhSachMonHoc(response.data.danhSachMonHoc);
    } catch (error) {
      console.error('Lỗi tải môn học:', error);
    }
  };

  const taiCauHoiTheoMonHocVaLop = async (subjectId, grade) => {
    try {
      const response = await layDanhSachCauHoiAPI(subjectId, grade);
      setDanhSachCauHoi(response.data.danhSachCauHoi);
    } catch (error) {
      console.error('Lỗi tải câu hỏi:', error);
    }
  };

  const moFormThem = () => {
    setFormData({
      subjectId: '',
      grade: '',
      title: '',
      description: '',
      timeLimit: 45
    });
    setCauHoiDaChon([]);
    setDanhSachCauHoi([]);
    setHienThiForm(true);
  };

  const dongForm = () => {
    setHienThiForm(false);
  };

  const taiCauHoiNganHang = async () => {
    try {
      setDangTaiCauHoi(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3001/api/giaovien/cauhoi-nganhang?subjectId=${formXaoTron.subjectId}&grade=${formXaoTron.grade}&chuDe=${formXaoTron.chuDe}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Không thể tải danh sách câu hỏi');
      }
      
      const result = await response.json();
      setDanhSachCauHoiNganHang(result.danhSachCauHoi || []);
    } catch (error) {
      console.error('Lỗi tải câu hỏi:', error);
      alert('Không thể tải danh sách câu hỏi');
    } finally {
      setDangTaiCauHoi(false);
    }
  };

  const moFormXaoTron = () => {
    setHienThiFormXaoTron(true);
    setFormXaoTron({
      subjectId: '',
      grade: '',
      chuDe: '',
      soLuong: 10,
      doKho: 'trungbinh',
      soMaDe: 3
    });
    setCauHoiDaChon([]);
    setDanhSachCauHoiNganHang([]);
  };

  const dongFormXaoTron = () => {
    setHienThiFormXaoTron(false);
    setFormXaoTron({
      subjectId: '',
      grade: '',
      chuDe: '',
      soLuong: 10,
      doKho: 'trungbinh',
      soMaDe: 3
    });
  };

  const xuLyThayDoiInput = (e) => {
    const { name, value } = e.target;
    const newFormData = {
      ...formData,
      [name]: value
    };
    setFormData(newFormData);

    // Khi đổi môn học hoặc lớp, load lại danh sách câu hỏi
    if (name === 'subjectId' || name === 'grade') {
      const subjectId = name === 'subjectId' ? value : newFormData.subjectId;
      const grade = name === 'grade' ? value : newFormData.grade;
      
      if (subjectId && grade) {
        taiCauHoiTheoMonHocVaLop(subjectId, grade);
      } else {
        setDanhSachCauHoi([]);
      }
      setCauHoiDaChon([]);
    }
  };

  const xuLyThayDoiInputXaoTron = (e) => {
    const { name, value } = e.target;
    setFormXaoTron({
      ...formXaoTron,
      [name]: value
    });
  };

  const xuLyXaoTronDeThi = async () => {
    if (!formXaoTron.subjectId || !formXaoTron.grade || !formXaoTron.soLuong || !formXaoTron.soMaDe) {
      alert('Vui lòng điền đầy đủ thông tin bắt buộc');
      return;
    }

    // Nếu đã chọn câu hỏi, kiểm tra số lượng
    if (cauHoiDaChon.length > 0 && cauHoiDaChon.length < formXaoTron.soLuong) {
      alert(`Số câu hỏi đã chọn (${cauHoiDaChon.length}) ít hơn số câu hỏi cần thiết (${formXaoTron.soLuong}). Vui lòng chọn thêm câu hỏi hoặc giảm số câu hỏi cần thiết.`);
      return;
    }

    try {
      setDangXaoTron(true);
      
      const requestData = {
        ...formXaoTron,
        selectedQuestions: cauHoiDaChon.length > 0 ? cauHoiDaChon : undefined
      };

      const response = await fetch('http://localhost:3001/api/giaovien/xaotron-dethi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(requestData)
      });

      const data = await response.json();

      if (response.ok) {
        alert(`Tạo thành công ${data.soLuongMaDe} mã đề thi xáo trộn!`);
        taiDanhSachDeThi();
        dongFormXaoTron();
        setHienThiChonCauHoi(false);
        setCauHoiDaChon([]);
      } else {
        console.error('Lỗi xáo trộn đề thi:', data);
        alert(`Lỗi: ${data.message || 'Có lỗi xảy ra khi xáo trộn đề thi'}`);
      }
    } catch (error) {
      console.error('Lỗi xáo trộn đề thi:', error);
      alert('Có lỗi xảy ra khi xáo trộn đề thi');
    } finally {
      setDangXaoTron(false);
    }
  };

  const xuLyChonCauHoi = (questionId) => {
    if (cauHoiDaChon.includes(questionId)) {
      setCauHoiDaChon(cauHoiDaChon.filter(id => id !== questionId));
    } else {
      setCauHoiDaChon([...cauHoiDaChon, questionId]);
    }
  };

  const xuLyChonTatCa = () => {
    if (cauHoiDaChon.length === danhSachCauHoiNganHang.length) {
      setCauHoiDaChon([]);
    } else {
      setCauHoiDaChon(danhSachCauHoiNganHang.map(c => c.id));
    }
  };

  const xuLyTaoDeThi = async (e) => {
    e.preventDefault();

    if (cauHoiDaChon.length === 0) {
      alert('Vui lòng chọn ít nhất 1 câu hỏi');
      return;
    }

    try {
      await taoDeThiAPI({
        ...formData,
        questionIds: cauHoiDaChon
      });
      alert('Tạo đề thi thành công!');
      dongForm();
      taiDanhSachDeThi();
    } catch (error) {
      alert('Lỗi: ' + (error.response?.data?.message || 'Không thể tạo đề thi'));
    }
  };

  const xuLyXoaDeThi = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa đề thi này?')) {
      try {
        await xoaDeThiAPI(id);
        alert('Xóa đề thi thành công!');
        taiDanhSachDeThi();
      } catch (error) {
        alert('Lỗi: ' + (error.response?.data?.message || 'Không thể xóa đề thi'));
      }
    }
  };

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>Quản Lý Đề Thi</h1>
          <p className="subtitle">Tạo đề thi từ ngân hàng câu hỏi</p>
        </div>
        <div>
          <button className="btn btn-secondary mr-2" onClick={() => navigate('/giaovien/dashboard')}>
            Về trang chủ
          </button>
          <button className="btn btn-danger" onClick={dangXuat}>
            Đăng xuất
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Danh sách đề thi</h2>
          <div className="header-actions">
            <button className="btn btn-warning" onClick={moFormXaoTron}>
              🔀 Xáo trộn đề thi
            </button>
            <button className="btn btn-success" onClick={moFormThem}>
              + Tạo đề thi mới
            </button>
          </div>
        </div>

        {dangTai ? (
          <div className="loading">Đang tải đề thi...</div>
        ) : (
          <>
            {danhSachDeThi.length === 0 ? (
              <p className="text-center mt-3">Chưa có đề thi nào</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>STT</th>
                    <th>Tên đề thi</th>
                    <th>Lớp</th>
                    <th>Môn học</th>
                    <th>Số câu hỏi</th>
                    <th>Mã đề</th>
                    <th>Thời gian (phút)</th>
                    <th>Người tạo</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {danhSachDeThi.map((dt, index) => (
                    <tr key={dt.id}>
                      <td>{index + 1}</td>
                      <td>{dt.title}</td>
                      <td><span className="subject-badge" style={{background: '#764ba2'}}>Lớp {dt.grade}</span></td>
                      <td>{dt.subjectName}</td>
                      <td>{dt.soLuongCauHoi}</td>
                      <td>
                        {dt.soLuongPhienBan > 0 ? (
                          <span className="version-badge" style={{background: '#48bb78'}}>
                            {dt.soLuongPhienBan} mã đề
                          </span>
                        ) : (
                          <span className="version-badge" style={{background: '#a0aec0'}}>
                            Không có
                          </span>
                        )}
                      </td>
                      <td>{dt.timeLimit}</td>
                      <td>{dt.createdByName}</td>
                      <td>
                        <button 
                          className="btn btn-danger btn-sm"
                          onClick={() => xuLyXoaDeThi(dt.id)}
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>

      {/* Form tạo đề thi */}
      {hienThiForm && (
        <div className="modal-overlay" onClick={dongForm}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <h2>Tạo đề thi mới</h2>
            <form onSubmit={xuLyTaoDeThi}>
              <div className="form-row">
                <div className="form-group">
                  <label>Lớp *</label>
                  <select
                    name="grade"
                    className="form-control"
                    value={formData.grade}
                    onChange={xuLyThayDoiInput}
                    required
                  >
                    <option value="">Chọn lớp</option>
                    <option value="10">Lớp 10</option>
                    <option value="11">Lớp 11</option>
                    <option value="12">Lớp 12</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Môn học *</label>
                  <select
                    name="subjectId"
                    className="form-control"
                    value={formData.subjectId}
                    onChange={xuLyThayDoiInput}
                    required
                  >
                    <option value="">Chọn môn học</option>
                    {danhSachMonHoc.map(mh => (
                      <option key={mh.id} value={mh.id}>{mh.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Thời gian (phút) *</label>
                  <input
                    type="number"
                    name="timeLimit"
                    className="form-control"
                    value={formData.timeLimit}
                    onChange={xuLyThayDoiInput}
                    required
                    min="1"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Tên đề thi *</label>
                <input
                  type="text"
                  name="title"
                  className="form-control"
                  value={formData.title}
                  onChange={xuLyThayDoiInput}
                  required
                />
              </div>

              <div className="form-group">
                <label>Mô tả</label>
                <textarea
                  name="description"
                  className="form-control"
                  value={formData.description}
                  onChange={xuLyThayDoiInput}
                  rows="2"
                />
              </div>

              {formData.subjectId && formData.grade && (
                <div className="form-group">
                  <label>Chọn câu hỏi ({cauHoiDaChon.length} đã chọn)</label>
                  <div className="questions-select-list">
                    {danhSachCauHoi.length === 0 ? (
                      <p className="text-center">Chưa có câu hỏi nào cho lớp {formData.grade} môn {danhSachMonHoc.find(m => m.id === formData.subjectId)?.name}</p>
                    ) : (
                      danhSachCauHoi.map((ch) => (
                        <div 
                          key={ch.id} 
                          className={`question-select-item ${cauHoiDaChon.includes(ch.id) ? 'selected' : ''}`}
                          onClick={() => xuLyChonCauHoi(ch.id)}
                        >
                          <input
                            type="checkbox"
                            checked={cauHoiDaChon.includes(ch.id)}
                            onChange={() => {}}
                          />
                          {ch.hasFormula ? (
                            <MathContent content={ch.content} />
                          ) : (
                            <span>{ch.content}</span>
                          )}
                          {ch.contentImage && <span style={{marginLeft: '10px', color: '#667eea'}}>📷</span>}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={dongForm}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-success">
                  Tạo đề thi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal xáo trộn đề thi */}
      {hienThiFormXaoTron && (
        <div className="modal-overlay" onClick={dongFormXaoTron}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🔀 Xáo trộn đề thi</h3>
              <button className="close-btn" onClick={dongFormXaoTron}>×</button>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); xuLyXaoTronDeThi(); }}>
              <div className="form-group">
                <label>Môn học *</label>
                <select
                  name="subjectId"
                  className="form-control"
                  value={formXaoTron.subjectId}
                  onChange={xuLyThayDoiInputXaoTron}
                  required
                >
                  <option value="">Chọn môn học</option>
                  {danhSachMonHoc.map(monHoc => (
                    <option key={monHoc.id} value={monHoc.id}>
                      {monHoc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Lớp *</label>
                <select
                  name="grade"
                  className="form-control"
                  value={formXaoTron.grade}
                  onChange={xuLyThayDoiInputXaoTron}
                  required
                >
                  <option value="">Chọn lớp</option>
                  <option value="10">Lớp 10</option>
                  <option value="11">Lớp 11</option>
                  <option value="12">Lớp 12</option>
                </select>
              </div>

              <div className="form-group">
                <label>Chủ đề</label>
                <input
                  type="text"
                  name="chuDe"
                  className="form-control"
                  value={formXaoTron.chuDe}
                  onChange={xuLyThayDoiInputXaoTron}
                  placeholder="VD: Đại số, Hình học, Lịch sử Việt Nam..."
                />
              </div>

              <div className="form-group">
                <label>Số lượng câu hỏi *</label>
                <input
                  type="number"
                  name="soLuong"
                  className="form-control"
                  value={formXaoTron.soLuong}
                  onChange={xuLyThayDoiInputXaoTron}
                  min="5"
                  max="50"
                  required
                />
              </div>

              <div className="form-group">
                <label>Độ khó</label>
                <select
                  name="doKho"
                  className="form-control"
                  value={formXaoTron.doKho}
                  onChange={xuLyThayDoiInputXaoTron}
                >
                  <option value="de">Dễ</option>
                  <option value="trungbinh">Trung bình</option>
                  <option value="kho">Khó</option>
                </select>
              </div>

              <div className="form-group">
                <label>Số mã đề cần tạo *</label>
                <input
                  type="number"
                  name="soMaDe"
                  className="form-control"
                  value={formXaoTron.soMaDe}
                  onChange={xuLyThayDoiInputXaoTron}
                  min="2"
                  max="10"
                  required
                />
              </div>

                <div className="form-group">
                  <button 
                    type="button" 
                    className="btn btn-info btn-sm"
                    onClick={() => {
                      if (!formXaoTron.subjectId || !formXaoTron.grade) {
                        alert('Vui lòng chọn môn học và lớp trước khi tải câu hỏi');
                        return;
                      }
                      taiCauHoiNganHang();
                      setHienThiChonCauHoi(true);
                    }}
                    disabled={dangTaiCauHoi}
                  >
                    {dangTaiCauHoi ? 'Đang tải...' : '📚 Chọn câu hỏi từ ngân hàng'}
                  </button>
                  {cauHoiDaChon.length > 0 && (
                    <span className="text-success ml-2">
                      Đã chọn {cauHoiDaChon.length} câu hỏi
                    </span>
                  )}
                </div>

                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={dongFormXaoTron}>
                    Hủy
                  </button>
                  <button type="submit" className="btn btn-warning" disabled={dangXaoTron}>
                    {dangXaoTron ? 'Đang xáo trộn...' : 'Xáo trộn đề thi'}
                  </button>
                </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal chọn câu hỏi từ ngân hàng */}
      {hienThiChonCauHoi && (
        <div className="modal-overlay" onClick={() => setHienThiChonCauHoi(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{maxWidth: '900px', maxHeight: '80vh', overflow: 'auto'}}>
            <div className="modal-header">
              <h3>📚 Chọn câu hỏi từ ngân hàng</h3>
              <button className="close-btn" onClick={() => setHienThiChonCauHoi(false)}>×</button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <button 
                  type="button" 
                  className="btn btn-primary btn-sm"
                  onClick={xuLyChonTatCa}
                >
                  {cauHoiDaChon.length === danhSachCauHoiNganHang.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                </button>
                <span className="ml-3">
                  Đã chọn: {cauHoiDaChon.length}/{danhSachCauHoiNganHang.length} câu hỏi
                </span>
              </div>

              <div style={{maxHeight: '400px', overflow: 'auto'}}>
                {danhSachCauHoiNganHang.map((cauHoi, index) => (
                  <div 
                    key={cauHoi.id} 
                    className={`question-item ${cauHoiDaChon.includes(cauHoi.id) ? 'selected' : ''}`}
                    style={{
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      padding: '15px',
                      marginBottom: '10px',
                      cursor: 'pointer',
                      backgroundColor: cauHoiDaChon.includes(cauHoi.id) ? '#e8f5e8' : '#fff'
                    }}
                    onClick={() => xuLyChonCauHoi(cauHoi.id)}
                  >
                    <div style={{display: 'flex', alignItems: 'flex-start', gap: '10px'}}>
                      <input 
                        type="checkbox" 
                        checked={cauHoiDaChon.includes(cauHoi.id)}
                        onChange={() => xuLyChonCauHoi(cauHoi.id)}
                        style={{marginTop: '5px'}}
                      />
                      <div style={{flex: 1}}>
                        <div style={{fontWeight: 'bold', marginBottom: '8px'}}>
                          Câu {index + 1}: {cauHoi.content}
                        </div>
                        <div style={{fontSize: '14px', color: '#666'}}>
                          <div>A. {cauHoi.optionA}</div>
                          <div>B. {cauHoi.optionB}</div>
                          <div>C. {cauHoi.optionC}</div>
                          <div>D. {cauHoi.optionD}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {danhSachCauHoiNganHang.length === 0 && (
                <div className="text-center" style={{padding: '20px', color: '#666'}}>
                  Không tìm thấy câu hỏi nào phù hợp với tiêu chí đã chọn.
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setHienThiChonCauHoi(false)}
              >
                Đóng
              </button>
              <button 
                type="button" 
                className="btn btn-success"
                onClick={() => {
                  if (cauHoiDaChon.length === 0) {
                    alert('Vui lòng chọn ít nhất một câu hỏi');
                    return;
                  }
                  setFormXaoTron({...formXaoTron, soLuong: cauHoiDaChon.length});
                  setHienThiChonCauHoi(false);
                }}
              >
                Xác nhận ({cauHoiDaChon.length} câu)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuanLyDeThi;

