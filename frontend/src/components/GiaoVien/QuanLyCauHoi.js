import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  layDanhSachCauHoiAPI, 
  layDanhSachMonHocAPI,
  themCauHoiAPI, 
  capNhatCauHoiAPI, 
  xoaCauHoiAPI,
  uploadCauHoiAPI,
  uploadImageCauHoiAPI,
  taoCauHoiBangAIAPI
} from '../../utils/api';
import MathContent from '../MathContent';
import { dangXuat } from '../../utils/auth';
import './GiaoVien.css';

function QuanLyCauHoi() {
  const navigate = useNavigate();
  const [danhSachCauHoi, setDanhSachCauHoi] = useState([]);
  const [danhSachMonHoc, setDanhSachMonHoc] = useState([]);
  const [monHocLoc, setMonHocLoc] = useState('');
  const [lopLoc, setLopLoc] = useState('');
  const [dangTai, setDangTai] = useState(true);
  const [hienThiForm, setHienThiForm] = useState(false);
  const [cauHoiDangSua, setCauHoiDangSua] = useState(null);
  const [formData, setFormData] = useState({
    subjectId: '',
    grade: '',
    content: '',
    contentImage: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: '',
    hasFormula: false
  });
  const [fileHinhAnh, setFileHinhAnh] = useState(null);
  const [dangUploadHinh, setDangUploadHinh] = useState(false);
  
  // State cho upload file
  const [hienThiModalUpload, setHienThiModalUpload] = useState(false);
  const [monHocUpload, setMonHocUpload] = useState('');
  const [lopUpload, setLopUpload] = useState('');
  const [fileUpload, setFileUpload] = useState(null);
  const [dangUpload, setDangUpload] = useState(false);
  const [ketQuaUpload, setKetQuaUpload] = useState(null);
  
  // State cho AI
  const [hienThiModalAI, setHienThiModalAI] = useState(false);
  const [formAI, setFormAI] = useState({
    subjectId: '',
    grade: '',
    chuDe: '',
    soLuong: 5,
    doKho: 'trungbinh'
  });
  const [dangTaoAI, setDangTaoAI] = useState(false);
  const [ketQuaAI, setKetQuaAI] = useState(null);

  useEffect(() => {
    taiDuLieu();
  }, [monHocLoc, lopLoc]);

  const taiDuLieu = async () => {
    try {
      setDangTai(true);
      const [cauHoiRes, monHocRes] = await Promise.all([
        layDanhSachCauHoiAPI(monHocLoc, lopLoc),
        layDanhSachMonHocAPI()
      ]);
      setDanhSachCauHoi(cauHoiRes.data.danhSachCauHoi);
      setDanhSachMonHoc(monHocRes.data.danhSachMonHoc);
    } catch (error) {
      console.error('Lỗi tải dữ liệu:', error);
    } finally {
      setDangTai(false);
    }
  };

  const moFormThem = () => {
    setCauHoiDangSua(null);
    setFormData({
      subjectId: '',
      grade: '',
      content: '',
      contentImage: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: '',
      hasFormula: false
    });
    setFileHinhAnh(null);
    setHienThiForm(true);
  };

  const moFormSua = (cauHoi) => {
    setCauHoiDangSua(cauHoi);
    setFormData({
      subjectId: cauHoi.subjectId || '',
      grade: cauHoi.grade || '',
      content: cauHoi.content,
      contentImage: cauHoi.contentImage || '',
      optionA: cauHoi.optionA,
      optionB: cauHoi.optionB,
      optionC: cauHoi.optionC,
      optionD: cauHoi.optionD,
      correctAnswer: cauHoi.correctAnswer,
      hasFormula: cauHoi.hasFormula || false
    });
    setFileHinhAnh(null);
    setHienThiForm(true);
  };

  const dongForm = () => {
    setHienThiForm(false);
    setCauHoiDangSua(null);
  };

  const xuLyThayDoiInput = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const xuLyChonHinhAnh = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileHinhAnh(file);
      
      // Upload ngay hình ảnh
      setDangUploadHinh(true);
      try {
        const formDataUpload = new FormData();
        formDataUpload.append('image', file);
        
        const response = await uploadImageCauHoiAPI(formDataUpload);
        setFormData({
          ...formData,
          contentImage: response.data.imageUrl
        });
      } catch (error) {
        alert('Lỗi upload hình ảnh: ' + (error.response?.data?.message || 'Không thể upload'));
        setFileHinhAnh(null);
      } finally {
        setDangUploadHinh(false);
      }
    }
  };

  const xoaHinhAnh = () => {
    setFormData({
      ...formData,
      contentImage: ''
    });
    setFileHinhAnh(null);
  };

  const xuLyLuuCauHoi = async (e) => {
    e.preventDefault();
    try {
      if (cauHoiDangSua) {
        await capNhatCauHoiAPI(cauHoiDangSua.id, formData);
        alert('Cập nhật câu hỏi thành công!');
      } else {
        await themCauHoiAPI(formData);
        alert('Thêm câu hỏi thành công!');
      }
      dongForm();
      taiDuLieu();
    } catch (error) {
      alert('Lỗi: ' + (error.response?.data?.message || 'Không thể lưu câu hỏi'));
    }
  };

  const xuLyXoaCauHoi = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa câu hỏi này?')) {
      try {
        await xoaCauHoiAPI(id);
        alert('Xóa câu hỏi thành công!');
        taiDuLieu();
      } catch (error) {
        alert('Lỗi: ' + (error.response?.data?.message || 'Không thể xóa câu hỏi'));
      }
    }
  };

  // Xử lý upload file
  const moModalUpload = () => {
    setMonHocUpload('');
    setLopUpload('');
    setFileUpload(null);
    setKetQuaUpload(null);
    setHienThiModalUpload(true);
  };

  const dongModalUpload = () => {
    setHienThiModalUpload(false);
    setMonHocUpload('');
    setLopUpload('');
    setFileUpload(null);
    setKetQuaUpload(null);
  };

  const xuLyChonFile = (e) => {
    const file = e.target.files[0];
    if (file) {
      const ext = file.name.toLowerCase().split('.').pop();
      if (ext === 'docx' || ext === 'xlsx') {
        setFileUpload(file);
      } else {
        alert('Chỉ chấp nhận file Word (.docx) hoặc Excel (.xlsx)');
        e.target.value = '';
      }
    }
  };

  const xuLyUploadFile = async (e) => {
    e.preventDefault();
    
    if (!monHocUpload) {
      alert('Vui lòng chọn môn học');
      return;
    }

    if (!lopUpload) {
      alert('Vui lòng chọn lớp');
      return;
    }
    
    if (!fileUpload) {
      alert('Vui lòng chọn file để upload');
      return;
    }

    setDangUpload(true);
    setKetQuaUpload(null);

    try {
      const formData = new FormData();
      formData.append('file', fileUpload);
      formData.append('subjectId', monHocUpload);
      formData.append('grade', lopUpload);

      const response = await uploadCauHoiAPI(formData);
      setKetQuaUpload(response.data.ketQua);
      
      // Reload danh sách câu hỏi
      taiDuLieu();
    } catch (error) {
      alert('Lỗi upload: ' + (error.response?.data?.message || 'Không thể upload file'));
    } finally {
      setDangUpload(false);
    }
  };

  // Xử lý AI
  const moModalAI = () => {
    setFormAI({
      subjectId: '',
      grade: '',
      chuDe: '',
      soLuong: 5,
      doKho: 'trungbinh'
    });
    setKetQuaAI(null);
    setHienThiModalAI(true);
  };

  const dongModalAI = () => {
    setHienThiModalAI(false);
    setFormAI({
      subjectId: '',
      grade: '',
      chuDe: '',
      soLuong: 5,
      doKho: 'trungbinh'
    });
    setKetQuaAI(null);
  };

  const xuLyThayDoiAI = (e) => {
    setFormAI({
      ...formAI,
      [e.target.name]: e.target.value
    });
  };

  const xuLyTaoAI = async (e) => {
    e.preventDefault();
    
    setDangTaoAI(true);
    setKetQuaAI(null);

    try {
      const response = await taoCauHoiBangAIAPI(formAI);
      setKetQuaAI(response.data.ketQua);
      
      // Hiển thị thông báo thành công
      const ketQua = response.data.ketQua;
      if (ketQua.soLuongThanhCong > 0) {
        alert(`✅ Tạo thành công ${ketQua.soLuongThanhCong}/${ketQua.tongSoCau} câu hỏi!\n\nCâu hỏi đã được lưu vào ngân hàng câu hỏi và có thể sử dụng ngay.`);
      }
      
      if (ketQua.soLuongLoi > 0) {
        alert(`⚠️ Có ${ketQua.soLuongLoi} câu hỏi bị lỗi và không được lưu.`);
      }
      
      // Reload danh sách câu hỏi để hiển thị câu hỏi mới
      await taiDuLieu();
      
      // Đóng modal sau 3 giây để người dùng có thể xem kết quả
      setTimeout(() => {
        dongModalAI();
      }, 3000);
      
    } catch (error) {
      console.error('Lỗi tạo câu hỏi AI:', error);
      alert('Lỗi tạo câu hỏi AI: ' + (error.response?.data?.message || 'Không thể kết nối AI service'));
    } finally {
      setDangTaoAI(false);
    }
  };

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>Quản Lý Câu Hỏi</h1>
          <p className="subtitle">Thêm, sửa, xóa câu hỏi trong ngân hàng</p>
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
          <div className="filter-group">
            <label>Lớp:</label>
            <select 
              className="form-control" 
              value={lopLoc} 
              onChange={(e) => setLopLoc(e.target.value)}
              style={{ width: '120px', marginRight: '15px' }}
            >
              <option value="">Tất cả</option>
              <option value="10">Lớp 10</option>
              <option value="11">Lớp 11</option>
              <option value="12">Lớp 12</option>
            </select>
            
            <label>Môn học:</label>
            <select 
              className="form-control" 
              value={monHocLoc} 
              onChange={(e) => setMonHocLoc(e.target.value)}
              style={{ width: '200px' }}
            >
              <option value="">Tất cả môn</option>
              {danhSachMonHoc.map(mh => (
                <option key={mh.id} value={mh.id}>{mh.name}</option>
              ))}
            </select>
          </div>
          <div>
            <button className="btn btn-primary mr-2" onClick={moModalAI} style={{background: '#f6ad55'}}>
              🤖 Dùng AI
            </button>
            <button className="btn btn-primary mr-2" onClick={moModalUpload}>
              📤 Upload File
            </button>
            <button className="btn btn-success" onClick={moFormThem}>
              + Thêm câu hỏi
            </button>
          </div>
        </div>

        {dangTai ? (
          <div className="loading">Đang tải câu hỏi...</div>
        ) : (
          <>
            {danhSachCauHoi.length === 0 ? (
              <p className="text-center mt-3">Chưa có câu hỏi nào</p>
            ) : (
              <div className="question-list">
                {danhSachCauHoi.map((ch, index) => (
                  <div key={ch.id} className="question-item">
                    <div className="question-header-item">
                      <span className="question-number">#{index + 1}</span>
                      <span className="subject-badge" style={{background: '#764ba2', marginRight: '5px'}}>Lớp {ch.grade}</span>
                      <span className="subject-badge">{ch.subjectName}</span>
                    </div>
                    {ch.hasFormula ? (
                      <MathContent content={`<p><strong>Câu hỏi:</strong> ${ch.content}</p>`} className="question-content" />
                    ) : (
                      <p className="question-content"><strong>Câu hỏi:</strong> {ch.content}</p>
                    )}
                    {ch.contentImage && (
                      <div className="question-image">
                        <img src={`http://localhost:5001${ch.contentImage}`} alt="Câu hỏi" style={{maxWidth: '100%', maxHeight: '300px', marginTop: '10px', borderRadius: '5px'}} />
                      </div>
                    )}
                    <div className="options-display">
                      {['A', 'B', 'C', 'D'].map(opt => {
                        const optContent = ch[`option${opt}`];
                        const isCorrect = ch.correctAnswer === opt;
                        const isImage = optContent && optContent.startsWith('IMG:');
                        
                        return (
                          <div key={opt} className={isCorrect ? 'option-correct' : ''}>
                            <strong>{opt}.</strong> {isImage ? (
                              <img src={`http://localhost:5001${optContent.replace('IMG:', '')}`} alt={`Đáp án ${opt}`} style={{maxHeight: '40px', marginLeft: '5px', verticalAlign: 'middle'}} />
                            ) : (
                              ch.hasFormula ? <MathContent content={optContent} /> : optContent
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="question-actions">
                      <button className="btn btn-primary btn-sm" onClick={() => moFormSua(ch)}>
                        Sửa
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => xuLyXoaCauHoi(ch.id)}>
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Form thêm/sửa câu hỏi */}
      {hienThiForm && (
        <div className="modal-overlay" onClick={dongForm}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{cauHoiDangSua ? 'Sửa câu hỏi' : 'Thêm câu hỏi mới'}</h2>
            <form onSubmit={xuLyLuuCauHoi}>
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
              </div>

              <div className="form-group">
                <label>Nội dung câu hỏi *</label>
                <textarea
                  name="content"
                  className="form-control"
                  value={formData.content}
                  onChange={xuLyThayDoiInput}
                  required
                  rows="3"
                  placeholder="Nhập nội dung. Dùng $ $ cho công thức inline, $$ $$ cho công thức riêng dòng. VD: $x^2 + y^2 = 1$"
                />
              </div>

              <div className="form-group">
                <label style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                  <input
                    type="checkbox"
                    name="hasFormula"
                    checked={formData.hasFormula}
                    onChange={xuLyThayDoiInput}
                  />
                  <span>Câu hỏi có chứa công thức toán học</span>
                </label>
              </div>

              <div className="form-group">
                <label>Hình ảnh đính kèm (Tùy chọn - cho môn Toán, Lý, Hóa)</label>
                <input
                  type="file"
                  className="form-control"
                  accept="image/*"
                  onChange={xuLyChonHinhAnh}
                  disabled={dangUploadHinh}
                />
                {dangUploadHinh && <p className="file-info">⏳ Đang upload hình ảnh...</p>}
                {formData.contentImage && (
                  <div className="image-preview">
                    <img src={`http://localhost:5001${formData.contentImage}`} alt="Preview" style={{maxWidth: '100%', maxHeight: '200px', marginTop: '10px'}} />
                    <button type="button" className="btn btn-danger btn-sm mt-2" onClick={xoaHinhAnh}>
                      Xóa hình ảnh
                    </button>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Đáp án A *</label>
                <input
                  type="text"
                  name="optionA"
                  className="form-control"
                  value={formData.optionA}
                  onChange={xuLyThayDoiInput}
                  required
                />
              </div>

              <div className="form-group">
                <label>Đáp án B *</label>
                <input
                  type="text"
                  name="optionB"
                  className="form-control"
                  value={formData.optionB}
                  onChange={xuLyThayDoiInput}
                  required
                />
              </div>

              <div className="form-group">
                <label>Đáp án C *</label>
                <input
                  type="text"
                  name="optionC"
                  className="form-control"
                  value={formData.optionC}
                  onChange={xuLyThayDoiInput}
                  required
                />
              </div>

              <div className="form-group">
                <label>Đáp án D *</label>
                <input
                  type="text"
                  name="optionD"
                  className="form-control"
                  value={formData.optionD}
                  onChange={xuLyThayDoiInput}
                  required
                />
              </div>

              <div className="form-group">
                <label>Đáp án đúng *</label>
                <select
                  name="correctAnswer"
                  className="form-control"
                  value={formData.correctAnswer}
                  onChange={xuLyThayDoiInput}
                  required
                >
                  <option value="">Chọn đáp án đúng</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={dongForm}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-success">
                  Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Upload File */}
      {hienThiModalUpload && (
        <div className="modal-overlay" onClick={dongModalUpload}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>📤 Upload File Câu Hỏi</h2>
            <p className="upload-instruction">
              Chấp nhận file Word (.docx) hoặc Excel (.xlsx) với format chuẩn
            </p>
            
            {!ketQuaUpload ? (
              <form onSubmit={xuLyUploadFile}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Lớp *</label>
                    <select
                      className="form-control"
                      value={lopUpload}
                      onChange={(e) => setLopUpload(e.target.value)}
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
                      className="form-control"
                      value={monHocUpload}
                      onChange={(e) => setMonHocUpload(e.target.value)}
                      required
                    >
                      <option value="">Chọn môn học</option>
                      {danhSachMonHoc.map(mh => (
                        <option key={mh.id} value={mh.id}>{mh.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Chọn file *</label>
                  <input
                    type="file"
                    className="form-control"
                    accept=".docx,.xlsx"
                    onChange={xuLyChonFile}
                    required
                  />
                  {fileUpload && (
                    <p className="file-info">✓ Đã chọn: {fileUpload.name}</p>
                  )}
                </div>

                <div className="upload-format-guide">
                  <h4>📋 Format chuẩn:</h4>
                  <pre className="format-example">
{`1. Nội dung câu hỏi?
A. Đáp án A
B. Đáp án B
C. Đáp án C
D. Đáp án D
→ Đáp án: A

2. Câu hỏi tiếp theo...`}
                  </pre>
                </div>

                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={dongModalUpload} disabled={dangUpload}>
                    Hủy
                  </button>
                  <button type="submit" className="btn btn-success" disabled={dangUpload}>
                    {dangUpload ? 'Đang xử lý...' : 'Upload'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="upload-result">
                <h3 className="result-title">✅ Kết quả Upload</h3>
                <div className="result-stats">
                  <div className="stat-item success">
                    <span className="stat-label">Thành công:</span>
                    <span className="stat-value">{ketQuaUpload.soLuongThanhCong} câu</span>
                  </div>
                  <div className="stat-item error">
                    <span className="stat-label">Lỗi:</span>
                    <span className="stat-value">{ketQuaUpload.soLuongLoi} câu</span>
                  </div>
                  <div className="stat-item total">
                    <span className="stat-label">Tổng:</span>
                    <span className="stat-value">{ketQuaUpload.tongSoCau} câu</span>
                  </div>
                </div>

                {ketQuaUpload.danhSachLoi.length > 0 && (
                  <div className="error-list">
                    <h4>❌ Danh sách lỗi:</h4>
                    <div className="error-items">
                      {ketQuaUpload.danhSachLoi.map((loi, index) => (
                        <div key={index} className="error-item">
                          <strong>Câu {loi.soThuTu}:</strong> {loi.content}
                          <ul>
                            {loi.loi.map((msg, i) => (
                              <li key={i}>{msg}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="modal-actions">
                  <button className="btn btn-primary" onClick={dongModalUpload}>
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal AI tạo câu hỏi */}
      {hienThiModalAI && (
        <div className="modal-overlay" onClick={dongModalAI}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>🤖 Tạo câu hỏi bằng AI</h2>
            <p className="upload-instruction">
              Sử dụng trí tuệ nhân tạo để tự động tạo câu hỏi trắc nghiệm
            </p>
            
            {!ketQuaAI ? (
              <form onSubmit={xuLyTaoAI}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Lớp *</label>
                    <select
                      name="grade"
                      className="form-control"
                      value={formAI.grade}
                      onChange={xuLyThayDoiAI}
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
                      value={formAI.subjectId}
                      onChange={xuLyThayDoiAI}
                      required
                    >
                      <option value="">Chọn môn học</option>
                      {danhSachMonHoc.map(mh => (
                        <option key={mh.id} value={mh.id}>{mh.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Chủ đề / Chương *</label>
                  <input
                    type="text"
                    name="chuDe"
                    className="form-control"
                    value={formAI.chuDe}
                    onChange={xuLyThayDoiAI}
                    required
                    placeholder="VD: Định luật Newton, Đạo hàm, Phản ứng hóa học..."
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Số lượng câu hỏi *</label>
                    <input
                      type="number"
                      name="soLuong"
                      className="form-control"
                      value={formAI.soLuong}
                      onChange={xuLyThayDoiAI}
                      required
                      min="1"
                      max="20"
                    />
                  </div>

                  <div className="form-group">
                    <label>Độ khó *</label>
                    <select
                      name="doKho"
                      className="form-control"
                      value={formAI.doKho}
                      onChange={xuLyThayDoiAI}
                    >
                      <option value="de">Dễ</option>
                      <option value="trungbinh">Trung bình</option>
                      <option value="kho">Khó</option>
                    </select>
                  </div>
                </div>

                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={dongModalAI} disabled={dangTaoAI}>
                    Hủy
                  </button>
                  <button type="submit" className="btn btn-success" disabled={dangTaoAI}>
                    {dangTaoAI ? '⏳ AI đang tạo câu hỏi...' : '✨ Tạo câu hỏi'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="upload-result">
                <h3 className="result-title">✅ Kết quả AI</h3>
                <div className="result-stats">
                  <div className="stat-item success">
                    <span className="stat-label">Thành công:</span>
                    <span className="stat-value">{ketQuaAI.soLuongThanhCong} câu</span>
                  </div>
                  <div className="stat-item error">
                    <span className="stat-label">Lỗi:</span>
                    <span className="stat-value">{ketQuaAI.soLuongLoi} câu</span>
                  </div>
                  <div className="stat-item total">
                    <span className="stat-label">Tổng:</span>
                    <span className="stat-value">{ketQuaAI.tongSoCau} câu</span>
                  </div>
                </div>

                {ketQuaAI.danhSachLoi && ketQuaAI.danhSachLoi.length > 0 && (
                  <div className="error-list">
                    <h4>❌ Danh sách lỗi:</h4>
                    <div className="error-items">
                      {ketQuaAI.danhSachLoi.map((loi, index) => (
                        <div key={index} className="error-item">
                          <strong>Câu {loi.soThuTu}:</strong> {loi.content}
                          <ul>
                            {loi.loi.map((msg, i) => (
                              <li key={i}>{msg}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="modal-actions">
                  <button className="btn btn-primary" onClick={dongModalAI}>
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default QuanLyCauHoi;

