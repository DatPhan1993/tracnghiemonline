import React, { useState, useEffect } from 'react';

function CauHinhHeThong() {
  const [cauHinh, setCauHinh] = useState({});
  const [dangTai, setDangTai] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);
  const [loi, setLoi] = useState('');
  const [thanhCong, setThanhCong] = useState('');

  useEffect(() => {
    taiCauHinh();
  }, []);

  const taiCauHinh = async () => {
    try {
      setDangTai(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/admin/config', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Không thể tải cấu hình hệ thống');
      }

      const result = await response.json();
      setCauHinh(result.configs);
    } catch (error) {
      console.error('Lỗi tải cấu hình:', error);
      setLoi('Không thể tải cấu hình hệ thống');
    } finally {
      setDangTai(false);
    }
  };

  const xuLyThayDoiInput = (key, value) => {
    setCauHinh(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        value: value
      }
    }));
  };

  const xuLyLuu = async () => {
    try {
      setDangLuu(true);
      setLoi('');
      setThanhCong('');
      
      // Chuẩn bị dữ liệu để gửi
      const configsToSend = {};
      Object.keys(cauHinh).forEach(key => {
        configsToSend[key] = cauHinh[key].value;
      });
      
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ configs: configsToSend })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Không thể cập nhật cấu hình');
      }

      setThanhCong('Cập nhật cấu hình thành công!');
    } catch (error) {
      setLoi(error.message);
    } finally {
      setDangLuu(false);
    }
  };

  const dinhDangGiaTri = (key, value) => {
    // Chuyển đổi bytes thành MB cho max_upload_size
    if (key === 'max_upload_size') {
      const mb = Math.round(parseInt(value) / 1024 / 1024 * 10) / 10;
      return `${mb} MB (${value} bytes)`;
    }
    return value;
  };

  const layLoaiInput = (key) => {
    if (key === 'max_upload_size') {
      return 'number';
    }
    if (key.includes('time') || key.includes('questions') || key.includes('score') || key.includes('codes')) {
      return 'number';
    }
    return 'text';
  };

  const layMinMax = (key) => {
    const constraints = {
      'default_exam_time': { min: 5, max: 180 },
      'max_questions_per_exam': { min: 1, max: 100 },
      'max_upload_size': { min: 1048576, max: 104857600 }, // 1MB to 100MB
      'max_ai_questions': { min: 1, max: 50 },
      'passing_score': { min: 0, max: 10 },
      'max_exam_codes': { min: 1, max: 50 }
    };
    return constraints[key] || {};
  };

  const layTenCauHinh = (key) => {
    const names = {
      'default_exam_time': 'Thời gian thi mặc định (phút)',
      'max_questions_per_exam': 'Số câu hỏi tối đa mỗi đề thi',
      'max_upload_size': 'Dung lượng upload tối đa (bytes)',
      'max_ai_questions': 'Số câu hỏi tối đa tạo bằng AI mỗi lần',
      'passing_score': 'Điểm đậu mặc định',
      'max_exam_codes': 'Số mã đề tối đa khi xáo trộn'
    };
    return names[key] || key;
  };

  if (dangTai) {
    return (
      <div className="loading">Đang tải cấu hình hệ thống...</div>
    );
  }

  if (Object.keys(cauHinh).length === 0) {
    return (
      <div className="alert alert-error">
        Không thể tải cấu hình hệ thống
      </div>
    );
  }

  return (
    <div>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px'}}>
        <h2>⚙️ Cấu hình hệ thống</h2>
        <button 
          className="btn btn-primary"
          onClick={xuLyLuu}
          disabled={dangLuu}
        >
          {dangLuu ? 'Đang lưu...' : '💾 Lưu cấu hình'}
        </button>
      </div>

      {loi && <div className="alert alert-error">{loi}</div>}
      {thanhCong && <div className="alert alert-success">{thanhCong}</div>}

      <div style={{
        background: '#f7fafc',
        padding: '30px',
        borderRadius: '15px',
        border: '2px solid #e2e8f0'
      }}>
        <div style={{display: 'grid', gap: '25px'}}>
          {Object.keys(cauHinh).map((key) => {
            const config = cauHinh[key];
            const inputType = layLoaiInput(key);
            const constraints = layMinMax(key);
            
            return (
              <div key={key} style={{
                background: 'white',
                padding: '20px',
                borderRadius: '12px',
                border: '2px solid #e2e8f0'
              }}>
                <div className="form-group">
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: '600',
                    color: '#2d3748',
                    fontSize: '1.1rem'
                  }}>
                    {layTenCauHinh(key)}
                  </label>
                  
                  <input
                    type={inputType}
                    className="form-control"
                    value={config.value}
                    onChange={(e) => xuLyThayDoiInput(key, e.target.value)}
                    min={constraints.min}
                    max={constraints.max}
                    style={{
                      fontSize: '1rem',
                      padding: '12px 16px'
                    }}
                  />
                  
                  {config.description && (
                    <div style={{
                      marginTop: '8px',
                      fontSize: '0.9rem',
                      color: '#718096',
                      fontStyle: 'italic'
                    }}>
                      {config.description}
                    </div>
                  )}
                  
                  {key === 'max_upload_size' && (
                    <div style={{
                      marginTop: '8px',
                      fontSize: '0.9rem',
                      color: '#4299e1',
                      fontWeight: '500'
                    }}>
                      Hiện tại: {dinhDangGiaTri(key, config.value)}
                    </div>
                  )}
                  
                  {(constraints.min !== undefined || constraints.max !== undefined) && (
                    <div style={{
                      marginTop: '8px',
                      fontSize: '0.9rem',
                      color: '#ed8936',
                      fontWeight: '500'
                    }}>
                      Giới hạn: {constraints.min !== undefined ? `tối thiểu ${constraints.min}` : ''}
                      {constraints.min !== undefined && constraints.max !== undefined ? ', ' : ''}
                      {constraints.max !== undefined ? `tối đa ${constraints.max}` : ''}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Thông tin bổ sung */}
      <div style={{
        marginTop: '30px',
        padding: '20px',
        background: '#e6fffa',
        borderRadius: '15px',
        border: '2px solid #81e6d9'
      }}>
        <h3 style={{color: '#2c7a7b', marginBottom: '15px'}}>💡 Lưu ý quan trọng:</h3>
        <ul style={{color: '#2c7a7b', margin: 0, paddingLeft: '20px'}}>
          <li>Thời gian thi mặc định áp dụng cho tất cả đề thi mới</li>
          <li>Giới hạn số câu hỏi giúp đảm bảo hiệu suất hệ thống</li>
          <li>Dung lượng upload ảnh hưởng đến tốc độ tải trang</li>
          <li>Điểm đậu mặc định dùng để đánh giá kết quả thi</li>
          <li>Thay đổi cấu hình sẽ áp dụng ngay lập tức</li>
        </ul>
      </div>
    </div>
  );
}

export default CauHinhHeThong;
