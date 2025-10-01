const Groq = require('groq-sdk');
const fs = require('fs');
const path = require('path');

// Khởi tạo GROQ client (có thể null nếu không có API key)
let groq = null;

// Hàm khởi tạo GROQ client
function initGroqClient() {
  try {
    // Kiểm tra file .env có tồn tại không
    const envPath = path.join(__dirname, '../.env');
    
    if (!fs.existsSync(envPath)) {
      console.log('⚠️  File .env không tồn tại. Vui lòng tạo file .env với cấu hình cần thiết.');
      return false;
    }
    
    // Kiểm tra API key
    const apiKey = process.env.GROQ_API_KEY;
    console.log('🔍 Kiểm tra GROQ API key:', apiKey ? 'Có API key' : 'Không có API key');
    
    if (apiKey && apiKey.trim() !== '' && !apiKey.includes('your_groq_api_key_here')) {
      groq = new Groq({
        apiKey: apiKey.trim()
      });
      console.log('✅ GROQ client khởi tạo thành công');
      return true;
    } else {
      console.log('⚠️  GROQ_API_KEY chưa được cấu hình hoặc không hợp lệ');
      console.log('🔍 API key hiện tại:', apiKey ? 'Có giá trị' : 'Không có giá trị');
      return false;
    }
  } catch (error) {
    console.error('⚠️  Lỗi khởi tạo GROQ client:', error.message);
    return false;
  }
}

// Khởi tạo client ngay khi load module
initGroqClient();

// Tạo câu hỏi bằng AI
async function taoCauHoiBangAI({ monHoc, chuDe, soLuong, doKho, lop }) {
  // Kiểm tra và thử khởi tạo lại GROQ client nếu cần
  if (!groq) {
    console.log('🔄 Thử khởi tạo lại GROQ client...');
    const initSuccess = initGroqClient();
    
    if (!initSuccess) {
      console.error('❌ Không thể khởi tạo GROQ client');
      const envPath = path.join(__dirname, '../.env');
      
      if (!fs.existsSync(envPath)) {
        throw new Error('File .env không tồn tại. Vui lòng tạo file .env với cấu hình cần thiết');
      } else {
        throw new Error('GROQ API key chưa được cấu hình hoặc không hợp lệ. Vui lòng kiểm tra GROQ_API_KEY trong file .env');
      }
    }
  }

  try {
    console.log('🤖 Bắt đầu tạo câu hỏi AI:', { monHoc, chuDe, soLuong, doKho, lop });
    const prompt = taoCauTrucPrompt(monHoc, chuDe, soLuong, doKho, lop);
    
    console.log('📝 Gọi GROQ API...');
    
    let response;
    let model = 'llama-3.1-70b-instant'; // model chính
    const fallbackModels = ['llama-3.1-8b-instant', 'mixtral-8x7b-32768']; // fallback list
    
    
    
    try {
      response = await groq.chat.completions.create({
        model: model,
        messages: [
          {
            role: 'system',
            content: 'Bạn là một giáo viên giàu kinh nghiệm chuyên soạn đề thi trắc nghiệm cho học sinh THPT. Hãy tạo câu hỏi chất lượng cao, chính xác về mặt học thuật. Trả về kết quả dưới dạng JSON với format: {"questions": [{"content": "Câu hỏi", "optionA": "A", "optionB": "B", "optionC": "C", "optionD": "D", "correctAnswer": "A"}]}'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7
      });
    } catch (modelError) {
      if (modelError.code === 'model_not_found' || modelError.message.includes('does not exist')) {
        console.log('⚠️ Model llama-3.1-70b-versatile không khả dụng, thử với llama-3.1-8b-instant...');
        const fallbackModel = 'llama-3.1-8b-instant';
        
        response = await groq.chat.completions.create({
          model: fallbackModel,
          messages: [
            {
              role: 'system',
              content: 'Bạn là một giáo viên giàu kinh nghiệm chuyên soạn đề thi trắc nghiệm cho học sinh THPT. Hãy tạo câu hỏi chất lượng cao, chính xác về mặt học thuật. Trả về kết quả dưới dạng JSON với format: {"questions": [{"content": "Câu hỏi", "optionA": "A", "optionB": "B", "optionC": "C", "optionD": "D", "correctAnswer": "A"}]}'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7
        });
        console.log(`✅ Sử dụng model: ${fallbackModel}`);
      } else {
        throw modelError; // Nếu lỗi khác thì throw lại
      }
    }
    
    if (!response) {
      console.log(`✅ Sử dụng model: ${model}`);
    }

    console.log('✅ Nhận được response từ GROQ');
    
    // Xử lý JSON parsing an toàn từ GROQ response
    let rawContent = response.choices[0].message.content;
    console.log('📄 Raw content từ GROQ:', rawContent.substring(0, 200) + '...');
    
    // Tìm phần JSON trong response (từ { đến } cuối cùng)
    const jsonMatch = rawContent.match(/\{[\s\S]*\}$/m) || rawContent.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      throw new Error("AI không trả về JSON hợp lệ. Nội dung: " + rawContent.substring(0, 500));
    }
    
    let ketQua;
    try {
      ketQua = JSON.parse(jsonMatch[0]);
      console.log('✅ Đã parse JSON thành công, số câu hỏi:', ketQua.questions?.length || 0);
      return ketQua.questions || [];
    } catch (parseError) {
      console.error("❌ Lỗi parse JSON:", parseError.message);
      console.error("❌ JSON content:", jsonMatch[0]);
      
      // Thử sửa JSON bị cắt ngắn
      try {
        const fixedJson = suaJsonBiCat(jsonMatch[0]);
        ketQua = JSON.parse(fixedJson);
        console.log('✅ Sửa JSON thành công, số câu hỏi:', ketQua.questions?.length || 0);
        return ketQua.questions || [];
      } catch (fixError) {
        console.error("❌ Không thể sửa JSON:", fixError.message);
        
        // Thử tạo câu hỏi từ JSON không hoàn chỉnh
        try {
          const partialQuestions = taoCauHoiTuJsonKhongHoanChinh(jsonMatch[0]);
          if (partialQuestions.length > 0) {
            console.log('✅ Tạo câu hỏi từ JSON không hoàn chỉnh, số câu hỏi:', partialQuestions.length);
            return partialQuestions;
          }
        } catch (partialError) {
          console.error("❌ Không thể tạo câu hỏi từ JSON không hoàn chỉnh:", partialError.message);
        }
        
        // Thử tìm JSON khác nếu có
        const alternativeMatch = rawContent.match(/\{[\s\S]*?"questions"[\s\S]*?\}/);
        if (alternativeMatch) {
          try {
            const fixedAltJson = suaJsonBiCat(alternativeMatch[0]);
            ketQua = JSON.parse(fixedAltJson);
            console.log('✅ Parse JSON thay thế thành công, số câu hỏi:', ketQua.questions?.length || 0);
            return ketQua.questions || [];
          } catch (altParseError) {
            console.error("❌ Lỗi parse JSON thay thế:", altParseError.message);
          }
        }
      }
      
      throw new Error("Không thể parse JSON từ AI. Nội dung: " + rawContent.substring(0, 500));
    }
  } catch (error) {
    console.error('❌ Lỗi gọi GROQ API:', error.message);
    console.error('❌ Chi tiết lỗi:', error);
    
    // Xử lý các loại lỗi khác nhau
    let errorMessage = 'Không thể kết nối với AI service';
    
    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      errorMessage = 'Lỗi kết nối mạng. Vui lòng kiểm tra kết nối internet';
    } else if (error.status === 401 || error.message.includes('401')) {
      errorMessage = 'API key không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại GROQ_API_KEY';
    } else if (error.status === 404 || error.code === 'model_not_found' || error.message.includes('does not exist')) {
      errorMessage = 'Model AI không khả dụng. Hệ thống đã thử fallback sang model khác nhưng vẫn thất bại';
    } else if (error.status === 429 || error.message.includes('429') || error.code === 'insufficient_quota') {
      errorMessage = 'API_KEY_HET_QUOTA'; // Dùng flag đặc biệt để xử lý fallback
    } else if (error.status === 500 || error.message.includes('500')) {
      errorMessage = 'Lỗi server GROQ. Vui lòng thử lại sau';
    } else if (error.status === 400 && error.message.includes('timeout')) {
      errorMessage = 'GROQ API không hỗ trợ timeout parameter. Đã được sửa tự động';
    } else if (error.status === 400 && error.message.includes('unsupported')) {
      errorMessage = 'GROQ API không hỗ trợ parameter này. Đã được sửa tự động';
    } else if (error.message.includes('AI không trả về JSON hợp lệ') || error.message.includes('Không thể parse JSON')) {
      errorMessage = 'AI không trả về định dạng JSON hợp lệ. Vui lòng thử lại';
    } else if (error.message.includes('timeout')) {
      errorMessage = 'Timeout khi gọi API. Vui lòng thử lại';
    }
    
    if (error.response) {
      console.error('❌ Response status:', error.response.status);
      console.error('❌ Response data:', error.response.data);
    }
    
    throw new Error(errorMessage + ': ' + error.message);
  }
}

// Tạo prompt cho AI
function taoCauTrucPrompt(monHoc, chuDe, soLuong, doKho, lop) {
  const doKhoMapping = {
    'de': 'dễ, phù hợp với học sinh trung bình',
    'trungbinh': 'trung bình, yêu cầu tư duy và vận dụng kiến thức',
    'kho': 'khó, yêu cầu tư duy cao và kết hợp nhiều kiến thức'
  };

  return `Tạo ${soLuong} câu hỏi trắc nghiệm cho môn ${monHoc}, lớp ${lop}, chủ đề "${chuDe}".

Yêu cầu:
- Độ khó: ${doKhoMapping[doKho] || 'trung bình'}
- Mỗi câu có 4 đáp án (A, B, C, D)
- Chỉ 1 đáp án đúng
- Câu hỏi phải chính xác, rõ ràng
- Phù hợp với chương trình THPT Việt Nam
- Nếu có công thức toán học, dùng ký hiệu Unicode hoặc text thông thường

QUAN TRỌNG: Trả về kết quả theo đúng format JSON sau, không có text thêm:
{"questions":[{"content":"Nội dung câu hỏi","optionA":"Đáp án A","optionB":"Đáp án B","optionC":"Đáp án C","optionD":"Đáp án D","correctAnswer":"A"}]}

Lưu ý: correctAnswer phải là "A", "B", "C", hoặc "D".`;
}

// Validate câu hỏi từ AI
function validateCauHoiAI(cauHoi) {
  const loi = [];
  
  if (!cauHoi.content || cauHoi.content.trim().length === 0) {
    loi.push('Thiếu nội dung câu hỏi');
  }
  
  if (!cauHoi.optionA || cauHoi.optionA.trim().length === 0) {
    loi.push('Thiếu đáp án A');
  }
  
  if (!cauHoi.optionB || cauHoi.optionB.trim().length === 0) {
    loi.push('Thiếu đáp án B');
  }
  
  if (!cauHoi.optionC || cauHoi.optionC.trim().length === 0) {
    loi.push('Thiếu đáp án C');
  }
  
  if (!cauHoi.optionD || cauHoi.optionD.trim().length === 0) {
    loi.push('Thiếu đáp án D');
  }
  
  if (!cauHoi.correctAnswer || !['A', 'B', 'C', 'D'].includes(cauHoi.correctAnswer.toUpperCase())) {
    loi.push('Đáp án đúng không hợp lệ');
  }
  
  return loi;
}

// Hàm test API key
async function testGroqAPIKey() {
  if (!groq) {
    return { success: false, message: 'GROQ client chưa được khởi tạo' };
  }
  
  try {
    console.log('🧪 Testing GROQ API key...');
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 5
    });
    
    console.log('✅ GROQ API key test thành công');
    return { success: true, message: 'API key hợp lệ' };
  } catch (error) {
    console.error('❌ GROQ API key test thất bại:', error.message);
    return { success: false, message: error.message };
  }
}

// Hàm tạo câu hỏi fallback từ database khi API hết quota
async function taoCauHoiFallback({ monHoc, chuDe, soLuong, doKho, lop }) {
  try {
    console.log('🔄 Sử dụng chế độ fallback - tạo câu hỏi từ database...');
    
    const db = require('../config/database').db;
    
    // Lấy câu hỏi mẫu từ database cùng môn học và lớp
    const [cauHoiMau] = await db.query(`
      SELECT q.*, s.name as subjectName 
      FROM Questions q
      LEFT JOIN Subjects s ON q.subjectId = s.id
      WHERE q.grade = ? 
      AND s.name LIKE ?
      ORDER BY RAND()
      LIMIT ?
    `, [lop, `%${monHoc}%`, Math.min(soLuong, 10)]);
    
    if (cauHoiMau.length === 0) {
      // Nếu không có câu hỏi cùng môn, lấy câu hỏi bất kỳ
      const [cauHoiBatKy] = await db.query(`
        SELECT * FROM Questions 
        WHERE grade = ?
        ORDER BY RAND()
        LIMIT ?
      `, [lop, Math.min(soLuong, 5)]);
      
      if (cauHoiBatKy.length === 0) {
        // Nếu database hoàn toàn trống, tạo câu hỏi mẫu cơ bản
        console.log('⚠️ Database trống, tạo câu hỏi mẫu cơ bản...');
        return taoCauHoiMauCoBan({ monHoc, chuDe, soLuong, lop });
      }
      
      return cauHoiBatKy.map(cauHoi => ({
        content: `[Fallback] ${cauHoi.content}`,
        optionA: cauHoi.optionA,
        optionB: cauHoi.optionB,
        optionC: cauHoi.optionC,
        optionD: cauHoi.optionD,
        correctAnswer: cauHoi.correctAnswer
      }));
    }
    
    // Tạo câu hỏi mới dựa trên câu hỏi mẫu
    const danhSachCauHoi = [];
    
    for (let i = 0; i < soLuong && i < cauHoiMau.length; i++) {
      const cauHoiGoc = cauHoiMau[i];
      
      // Tạo biến thể của câu hỏi với nội dung phù hợp với chủ đề
      const noiDungMoi = cauHoiGoc.content
        .replace(/Câu \d+[\.:]?\s*/i, '')
        .replace(/\[.*?\]/g, '') // Loại bỏ các tag cũ
        .trim();
        
      const cauHoiMoi = {
        content: `[${chuDe}] ${noiDungMoi}`,
        optionA: cauHoiGoc.optionA,
        optionB: cauHoiGoc.optionB,
        optionC: cauHoiGoc.optionC,
        optionD: cauHoiGoc.optionD,
        correctAnswer: cauHoiGoc.correctAnswer
      };
      
      danhSachCauHoi.push(cauHoiMoi);
    }
    
    console.log(`✅ Đã tạo ${danhSachCauHoi.length} câu hỏi fallback từ database`);
    return danhSachCauHoi;
    
  } catch (error) {
    console.error('❌ Lỗi tạo câu hỏi fallback:', error);
    throw new Error('Không thể tạo câu hỏi fallback từ database: ' + error.message);
  }
}

// Hàm tạo câu hỏi mẫu cơ bản khi database trống
function taoCauHoiMauCoBan({ monHoc, chuDe, soLuong, lop }) {
  const danhSachCauHoi = [];
  
  for (let i = 1; i <= soLuong; i++) {
    danhSachCauHoi.push({
      content: `[${chuDe}] Câu hỏi ${i} về ${monHoc} lớp ${lop}`,
      optionA: 'Đáp án A',
      optionB: 'Đáp án B', 
      optionC: 'Đáp án C',
      optionD: 'Đáp án D',
      correctAnswer: 'A'
    });
  }
  
  console.log(`✅ Đã tạo ${danhSachCauHoi.length} câu hỏi mẫu cơ bản`);
  return danhSachCauHoi;
}

// Hàm tạo câu hỏi từ JSON không hoàn chỉnh
function taoCauHoiTuJsonKhongHoanChinh(jsonString) {
  try {
    const questions = [];
    
    // Tìm tất cả các câu hỏi hoàn chỉnh trong JSON
    const questionMatches = jsonString.match(/\{[^{}]*?"content"[^{}]*?"optionA"[^{}]*?"optionB"[^{}]*?"optionC"[^{}]*?"optionD"[^{}]*?"correctAnswer"[^{}]*?\}/g);
    
    if (questionMatches) {
      for (const match of questionMatches) {
        try {
          const question = JSON.parse(match);
          if (question.content && question.optionA && question.optionB && question.optionC && question.optionD && question.correctAnswer) {
            questions.push(question);
          }
        } catch (parseError) {
          console.log('⚠️ Bỏ qua câu hỏi không hợp lệ:', match.substring(0, 50) + '...');
        }
      }
    }
    
    console.log(`🔧 Tìm thấy ${questions.length} câu hỏi từ JSON không hoàn chỉnh`);
    return questions;
    
  } catch (error) {
    console.error('❌ Lỗi tạo câu hỏi từ JSON không hoàn chỉnh:', error.message);
    return [];
  }
}

// Hàm sửa JSON bị cắt ngắn
function suaJsonBiCat(jsonString) {
  try {
    // Loại bỏ khoảng trắng thừa
    let cleanedJson = jsonString.trim();
    
    // Kiểm tra nếu JSON bị cắt ngắn
    if (!cleanedJson.endsWith('}') && !cleanedJson.endsWith(']')) {
      console.log('🔧 JSON bị cắt ngắn, đang sửa...');
      
      // Đếm số dấu { và } để tìm vị trí cần đóng
      let openBraces = 0;
      let openBrackets = 0;
      let lastValidPosition = -1;
      
      for (let i = 0; i < cleanedJson.length; i++) {
        if (cleanedJson[i] === '{') openBraces++;
        else if (cleanedJson[i] === '}') openBraces--;
        else if (cleanedJson[i] === '[') openBrackets++;
        else if (cleanedJson[i] === ']') openBrackets--;
        
        // Nếu tất cả đã đóng, đây là vị trí hợp lệ
        if (openBraces === 0 && openBrackets === 0) {
          lastValidPosition = i;
        }
      }
      
      if (lastValidPosition > 0) {
        cleanedJson = cleanedJson.substring(0, lastValidPosition + 1);
      } else {
        // Nếu không tìm được vị trí hợp lệ, thử đóng thủ công
        while (openBrackets > 0) {
          cleanedJson += ']';
          openBrackets--;
        }
        while (openBraces > 0) {
          cleanedJson += '}';
          openBraces--;
        }
      }
    }
    
    console.log('🔧 JSON đã được sửa:', cleanedJson.substring(0, 100) + '...');
    return cleanedJson;
    
  } catch (error) {
    console.error('❌ Lỗi sửa JSON:', error.message);
    return jsonString; // Trả về nguyên bản nếu không sửa được
  }
}

module.exports = { taoCauHoiBangAI, validateCauHoiAI, testGroqAPIKey, taoCauHoiFallback };

