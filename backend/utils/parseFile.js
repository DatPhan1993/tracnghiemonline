const mammoth = require('mammoth');
const xlsx = require('xlsx');
const fs = require('fs');
const JSZip = require('jszip');
const { DOMParser } = require('xmldom');
const MathMLToLaTeX = require('mathml-to-latex');

// Parse file Word (.docx) - Đọc trực tiếp từ XML
async function parseWordFile(filePath) {
  try {
    const data = fs.readFileSync(filePath);
    const zip = await JSZip.loadAsync(data);
    
    // Đọc file document.xml
    const documentXml = await zip.file('word/document.xml').async('string');
    
    // Đọc relationships để map image IDs
    const relsXml = await zip.file('word/_rels/document.xml.rels').async('string');
    const imageMap = parseRelationships(relsXml);
    
    // Extract tất cả hình ảnh từ Word
    const images = await extractAllImages(zip);
    
    // Parse XML với context hình ảnh
    const result = parseDocumentXmlWithImages(documentXml, imageMap, images, filePath);
    
    return result;
  } catch (error) {
    throw new Error('Lỗi đọc file Word: ' + error.message);
  }
}

// Parse relationships để map rId với file name
function parseRelationships(xml) {
  const map = new Map();
  const regex = /<Relationship[^>]*Id="([^"]*)"[^>]*Target="([^"]*)"/g;
  let match;
  
  while ((match = regex.exec(xml)) !== null) {
    map.set(match[1], match[2]);
  }
  
  return map;
}

// Extract tất cả hình ảnh từ ZIP
async function extractAllImages(zip) {
  const images = new Map();
  
  const mediaFiles = Object.keys(zip.files).filter(name => name.startsWith('word/media/'));
  
  for (const fileName of mediaFiles) {
    const file = zip.files[fileName];
    if (!file.dir) {
      const imageData = await file.async('nodebuffer');
      const imageName = fileName.replace('word/media/', '');
      images.set(imageName, imageData);
    }
  }
  
  return images;
}

// Parse document.xml với thông tin hình ảnh
function parseDocumentXmlWithImages(xml, imageMap, images, originalFilePath) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');
  
  const paragraphs = doc.getElementsByTagName('w:p');
  const danhSachCauHoi = [];
  const danhSachLoi = [];
  
  // Tìm bảng đáp án
  const allText = extractTextFromDocumentXml(xml);
  const lines = allText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const bangDapAn = timBangDapAn(lines);
  
  let cauHoiHienTai = null;
  let imageCounter = 0;
  const timestamp = Date.now();
  
  for (let i = 0; i < paragraphs.length; i++) {
    const para = paragraphs[i];
    const paraText = extractTextFromParagraph(para).trim();
    
    if (!paraText || paraText.toLowerCase() === 'đáp án') continue;
    
    // Kiểm tra xem có phải câu hỏi mới không
    const regexCauHoi = /^Câu\s+(\d+)\s*\([^)]+\)\.\s*(.+)/i;
    const match = paraText.match(regexCauHoi);
    
    if (match) {
      // Lưu câu hỏi trước (nếu có)
      if (cauHoiHienTai) {
        const dapAn = bangDapAn.get(cauHoiHienTai.soThuTu);
        if (dapAn) {
          cauHoiHienTai.correctAnswer = dapAn;
          cauHoiHienTai.hasFormula = true;
          danhSachCauHoi.push(cauHoiHienTai);
        }
      }
      
      // Tạo câu hỏi mới
      cauHoiHienTai = {
        soThuTu: parseInt(match[1]),
        content: match[2].trim(),
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctAnswer: '',
        hasFormula: false,
        hinhAnhDapAn: []
      };
      
      // Tìm hình ảnh trong câu hỏi
      const objects = para.getElementsByTagName('w:object');
      for (let j = 0; j < objects.length; j++) {
        const imageData = objects[j].getElementsByTagName('v:imagedata')[0];
        if (imageData) {
          const rId = imageData.getAttribute('r:id');
          const imagePath = imageMap.get(rId);
          if (imagePath) {
            const imageName = imagePath.replace('media/', '');
            const imageBuffer = images.get(imageName);
            if (imageBuffer) {
              const savedPath = `/uploads/images/eq-${timestamp}-${imageCounter}.wmf`;
              cauHoiHienTai.hinhAnhDapAn.push(savedPath);
              
              // Lưu file hình
              const outputPath = `uploads/images/eq-${timestamp}-${imageCounter}.wmf`;
              fs.writeFileSync(outputPath, imageBuffer);
              imageCounter++;
            }
          }
        }
      }
    } else {
      // Đây có thể là dòng đáp án
      if (cauHoiHienTai && paraText.match(/^[A-D]\./)) {
        const option = paraText[0];
        const noiDung = paraText.substring(2).trim();
        
        // Tìm hình trong paragraph này
        const objects = para.getElementsByTagName('w:object');
        let hinhDapAn = noiDung;
        
        if (objects.length > 0) {
          for (let j = 0; j < objects.length; j++) {
            const imageData = objects[j].getElementsByTagName('v:imagedata')[0];
            if (imageData) {
              const rId = imageData.getAttribute('r:id');
              const imagePath = imageMap.get(rId);
              if (imagePath) {
                const imageName = imagePath.replace('media/', '');
                const imageBuffer = images.get(imageName);
                if (imageBuffer) {
                  const savedPath = `/uploads/images/eq-${timestamp}-${imageCounter}.wmf`;
                  hinhDapAn = `IMG:${savedPath}`;
                  
                  // Lưu file hình
                  const outputPath = `uploads/images/eq-${timestamp}-${imageCounter}.wmf`;
                  fs.writeFileSync(outputPath, imageBuffer);
                  imageCounter++;
                }
              }
            }
          }
        }
        
        cauHoiHienTai[`option${option}`] = hinhDapAn || '[Trống]';
      }
    }
  }
  
  // Lưu câu hỏi cuối
  if (cauHoiHienTai) {
    const dapAn = bangDapAn.get(cauHoiHienTai.soThuTu);
    if (dapAn) {
      cauHoiHienTai.correctAnswer = dapAn;
      cauHoiHienTai.hasFormula = true;
      danhSachCauHoi.push(cauHoiHienTai);
    }
  }
  
  return { danhSachCauHoi, danhSachLoi };
}

// Extract text từ document.xml của Word
function extractTextFromDocumentXml(xml) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');
  
  // Lấy tất cả paragraph
  const paragraphs = doc.getElementsByTagName('w:p');
  const lines = [];
  
  for (let i = 0; i < paragraphs.length; i++) {
    const para = paragraphs[i];
    let paraText = extractTextFromParagraph(para);
    
    if (paraText.trim()) {
      lines.push(paraText.trim());
    }
  }
  
  return lines.join('\n');
}

// Extract text từ một paragraph, bao gồm cả công thức
function extractTextFromParagraph(para) {
  let text = '';
  
  // Lấy tất cả run (w:r) trong paragraph
  const runs = para.getElementsByTagName('w:r');
  
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i];
    
    // Lấy text thông thường
    const textNodes = run.getElementsByTagName('w:t');
    for (let j = 0; j < textNodes.length; j++) {
      text += textNodes[j].textContent || '';
    }
    
    // Lấy ký hiệu toán học (Symbol font)
    const symbols = run.getElementsByTagName('w:sym');
    for (let j = 0; j < symbols.length; j++) {
      const charAttr = symbols[j].getAttribute('w:char');
      if (charAttr) {
        try {
          const charCode = parseInt(charAttr, 16);
          text += convertSymbolToLaTeX(charCode);
        } catch (e) {
          text += ' ';
        }
      }
    }
  }
  
  // Lấy công thức MathML (OMML)
  const mathNodes = para.getElementsByTagName('m:oMath');
  for (let i = 0; i < mathNodes.length; i++) {
    const mathContent = extractMathContent(mathNodes[i]);
    text += ' $' + mathContent + '$ ';
  }
  
  return text;
}

// Convert symbol code sang LaTeX
function convertSymbolToLaTeX(charCode) {
  const symbolMap = {
    0x03B1: '\\alpha', 0x03B2: '\\beta', 0x03B3: '\\gamma', 0x03B4: '\\delta',
    0x03B5: '\\epsilon', 0x03B8: '\\theta', 0x03BB: '\\lambda', 0x03BC: '\\mu',
    0x03C0: '\\pi', 0x03C3: '\\sigma', 0x03C6: '\\phi', 0x03C9: '\\omega',
    0x0394: '\\Delta', 0x2211: '\\sum', 0x221E: '\\infty', 0x2260: '\\neq',
    0x2264: '\\leq', 0x2265: '\\geq', 0x00B1: '\\pm', 0x00D7: '\\times',
    0x00F7: '\\div', 0x221A: '\\sqrt', 0x222B: '\\int'
  };
  
  return symbolMap[charCode] || String.fromCharCode(charCode);
}

// Extract nội dung từ OMML (Office Math ML) - Convert sang LaTeX
function extractMathContent(mathNode) {
  try {
    // Lấy toàn bộ XML của công thức
    const serializer = new (require('xmldom').XMLSerializer)();
    const mathXml = serializer.serializeToString(mathNode);
    
    // Thử convert OMML sang MathML rồi sang LaTeX
    // OMML (Office Math ML) có cấu trúc riêng, cần parse các thẻ như m:f (fraction), m:num, m:den, m:sup, m:sub...
    let latex = parseOMMLToLaTeX(mathNode);
    
    if (!latex || latex.trim().length === 0) {
      latex = 'x';  // Default simple variable
    }
    
    return latex;
  } catch (error) {
    return 'x';  // Fallback
  }
}

// Parse OMML (Office Math ML) sang LaTeX
function parseOMMLToLaTeX(node) {
  const nodeName = node.localName || node.tagName;
  let latex = '';
  
  switch(nodeName) {
    case 'm:oMath':
    case 'm:e':
      // Element - parse children
      for (let i = 0; i < node.childNodes.length; i++) {
        latex += parseOMMLToLaTeX(node.childNodes[i]);
      }
      break;
      
    case 'm:f':  // Fraction
      const num = node.getElementsByTagName('m:num')[0];
      const den = node.getElementsByTagName('m:den')[0];
      if (num && den) {
        latex += '\\frac{' + parseOMMLToLaTeX(num) + '}{' + parseOMMLToLaTeX(den) + '}';
      }
      break;
      
    case 'm:rad':  // Radical (sqrt)
      const deg = node.getElementsByTagName('m:deg')[0];
      const radE = node.getElementsByTagName('m:e')[0];
      if (deg && parseOMMLToLaTeX(deg).trim()) {
        latex += '\\sqrt[' + parseOMMLToLaTeX(deg) + ']{' + parseOMMLToLaTeX(radE) + '}';
      } else if (radE) {
        latex += '\\sqrt{' + parseOMMLToLaTeX(radE) + '}';
      }
      break;
      
    case 'm:sSup':  // Superscript
      const supE = node.getElementsByTagName('m:e')[0];
      const sup = node.getElementsByTagName('m:sup')[0];
      if (supE && sup) {
        latex += parseOMMLToLaTeX(supE) + '^{' + parseOMMLToLaTeX(sup) + '}';
      }
      break;
      
    case 'm:sSub':  // Subscript
      const subE = node.getElementsByTagName('m:e')[0];
      const sub = node.getElementsByTagName('m:sub')[0];
      if (subE && sub) {
        latex += parseOMMLToLaTeX(subE) + '_{' + parseOMMLToLaTeX(sub) + '}';
      }
      break;
      
    case 'm:r':  // Run
      const textNodes = node.getElementsByTagName('m:t');
      for (let i = 0; i < textNodes.length; i++) {
        latex += textNodes[i].textContent || '';
      }
      break;
      
    case 'm:t':  // Text
      latex += node.textContent || '';
      break;
      
    default:
      // Parse children
      for (let i = 0; i < node.childNodes.length; i++) {
        const child = node.childNodes[i];
        if (child.nodeType === 1) {  // Element node
          latex += parseOMMLToLaTeX(child);
        }
      }
  }
  
  return latex;
}

// Parse file Excel (.xlsx)
function parseExcelFile(filePath) {
  try {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0]; // Lấy sheet đầu tiên
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
    
    // Chuyển mảng thành text theo format chuẩn
    const text = data.map(row => row.join('\n')).join('\n');
    return parseCauHoiTuText(text);
  } catch (error) {
    throw new Error('Lỗi đọc file Excel: ' + error.message);
  }
}

// Parse text thành danh sách câu hỏi
function parseCauHoiTuText(text) {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  const danhSachCauHoi = [];
  const danhSachLoi = [];
  
  // Tìm bảng đáp án ở cuối file
  const bangDapAn = timBangDapAn(lines);
  
  let i = 0;
  
  while (i < lines.length) {
    // Dừng lại nếu gặp dòng "Đáp án" (bảng đáp án)
    if (lines[i].toLowerCase() === 'đáp án') {
      break;
    }
    
    // Tìm dòng bắt đầu câu hỏi (số thứ tự)
    // Hỗ trợ 3 format: 
    // - "1. Câu hỏi"
    // - "Câu 1: Câu hỏi"
    // - "Câu 1 (TH). Câu hỏi" (có ký hiệu độ khó)
    const regexSoThuTu1 = /^(\d+)\.\s*(.+)/;  // Format: "1. Câu hỏi"
    const regexSoThuTu2 = /^Câu\s+(\d+):\s*(.+)/i;  // Format: "Câu 1: Câu hỏi"
    const regexSoThuTu3 = /^Câu\s+(\d+)\s*\([^)]+\)\.\s*(.+)/i;  // Format: "Câu 1 (TH). Câu hỏi"
    
    const matchSoThuTu1 = lines[i].match(regexSoThuTu1);
    const matchSoThuTu2 = lines[i].match(regexSoThuTu2);
    const matchSoThuTu3 = lines[i].match(regexSoThuTu3);
    const matchSoThuTu = matchSoThuTu3 || matchSoThuTu2 || matchSoThuTu1;
    
    if (matchSoThuTu) {
      const fullLine = matchSoThuTu[2].trim(); // Nội dung đầy đủ sau số thứ tự
      
      // Kiểm tra xem toàn bộ câu hỏi có nằm trên 1 dòng không
      // Pattern: "Câu hỏi? A. Đáp án A B. Đáp án B C. Đáp án C D. Đáp án D → Đáp án: X"
      const regexFullLine = /^(.+?)\s+A\.\s+(.+?)\s+B\.\s+(.+?)\s+C\.\s+(.+?)\s+D\.\s+(.+?)\s+(?:→\s*)?Đáp án\s*:\s*([A-D])/i;
      const matchFullLine = fullLine.match(regexFullLine);
      
      if (matchFullLine) {
        // Trường hợp 1: Tất cả trên 1 dòng
        const cauHoi = {
          soThuTu: parseInt(matchSoThuTu[1]),
          content: matchFullLine[1].trim(),
          optionA: matchFullLine[2].trim(),
          optionB: matchFullLine[3].trim(),
          optionC: matchFullLine[4].trim(),
          optionD: matchFullLine[5].trim(),
          correctAnswer: matchFullLine[6].toUpperCase()
        };
        
        const skipOptionCheck = bangDapAn.size > 0;
        const loi = validateCauHoi(cauHoi, skipOptionCheck);
        if (loi.length === 0 || skipOptionCheck) {
          danhSachCauHoi.push(cauHoi);
        } else {
          danhSachLoi.push({
            soThuTu: cauHoi.soThuTu,
            content: cauHoi.content.substring(0, 50) + '...',
            loi: loi
          });
        }
        i++;
      } else {
        // Trường hợp 2: Mỗi phần trên một dòng riêng
        const cauHoi = {
          soThuTu: parseInt(matchSoThuTu[1]),
          content: fullLine,
          optionA: '',
          optionB: '',
          optionC: '',
          optionD: '',
          correctAnswer: ''
        };
        
        i++; // Chuyển sang dòng tiếp theo
        
        // Đọc 4 đáp án A, B, C, D
        const regexDapAn = /^([A-D])\.\s*(.+)/;
        let demDapAn = 0;
        
        while (i < lines.length && demDapAn < 4) {
          const matchDapAn = lines[i].match(regexDapAn);
          
          if (matchDapAn) {
            const kyHieu = matchDapAn[1];
            const noiDung = matchDapAn[2].trim();
            
            cauHoi[`option${kyHieu}`] = noiDung;
            demDapAn++;
            i++;
          } else {
            break;
          }
        }
        
        // Tìm đáp án đúng (→ Đáp án: X hoặc Đáp án: X)
        const regexDapAnDung = /(?:→\s*)?Đáp án\s*:\s*([A-D])/i;
        
        if (i < lines.length) {
          const matchDapAnDung = lines[i].match(regexDapAnDung);
          
          if (matchDapAnDung) {
            cauHoi.correctAnswer = matchDapAnDung[1].toUpperCase();
            i++;
          } else {
            // Thử tìm ở dòng tiếp theo
            if (i + 1 < lines.length) {
              const matchDapAnDungNext = lines[i + 1].match(regexDapAnDung);
              if (matchDapAnDungNext) {
                cauHoi.correctAnswer = matchDapAnDungNext[1].toUpperCase();
                i += 2;
              }
            }
          }
        }
        
        // Validate câu hỏi - nếu có bảng đáp án thì skip check option
        const skipOptionCheck = bangDapAn.size > 0;
        const loi = validateCauHoi(cauHoi, skipOptionCheck);
        
        if (loi.length === 0 || skipOptionCheck) {
          danhSachCauHoi.push(cauHoi);
        } else {
          danhSachLoi.push({
            soThuTu: cauHoi.soThuTu,
            content: cauHoi.content.substring(0, 50) + '...',
            loi: loi
          });
        }
      }
    } else {
      i++; // Bỏ qua dòng không phải câu hỏi
    }
  }
  
  return { danhSachCauHoi, danhSachLoi };
}

// Tìm bảng đáp án ở cuối file
function timBangDapAn(lines) {
  const bangDapAn = new Map();
  let batDauBangDapAn = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Tìm dòng "Đáp án"
    if (line.toLowerCase() === 'đáp án') {
      batDauBangDapAn = true;
      continue;
    }
    
    // Nếu đã vào phần bảng đáp án, parse từng dòng
    if (batDauBangDapAn) {
      // Format: "1-A", "2-B", "10-C"
      const regexDapAn = /^(\d+)-([A-D])$/i;
      const match = line.match(regexDapAn);
      
      if (match) {
        const soThuTu = parseInt(match[1]);
        const dapAn = match[2].toUpperCase();
        bangDapAn.set(soThuTu, dapAn);
      }
    }
  }
  
  return bangDapAn;
}

// Validate câu hỏi
function validateCauHoi(cauHoi, skipOptionCheck = false) {
  const loi = [];
  
  if (!cauHoi.content || cauHoi.content.length === 0) {
    loi.push('Thiếu nội dung câu hỏi');
  }
  
  // Nếu skipOptionCheck = true (file có bảng đáp án), không check option trống
  if (!skipOptionCheck) {
    if (!cauHoi.optionA || cauHoi.optionA.length === 0) {
      loi.push('Thiếu đáp án A');
    }
    
    if (!cauHoi.optionB || cauHoi.optionB.length === 0) {
      loi.push('Thiếu đáp án B');
    }
    
    if (!cauHoi.optionC || cauHoi.optionC.length === 0) {
      loi.push('Thiếu đáp án C');
    }
    
    if (!cauHoi.optionD || cauHoi.optionD.length === 0) {
      loi.push('Thiếu đáp án D');
    }
  }
  
  if (!cauHoi.correctAnswer || !['A', 'B', 'C', 'D'].includes(cauHoi.correctAnswer)) {
    loi.push('Thiếu hoặc sai đáp án đúng (phải là A, B, C hoặc D)');
  }
  
  return loi;
}

// Hàm chính để parse file dựa vào extension
async function parseFile(filePath) {
  const ext = filePath.toLowerCase().split('.').pop();
  
  if (ext === 'docx') {
    return await parseWordFile(filePath);
  } else if (ext === 'xlsx') {
    return parseExcelFile(filePath);
  } else {
    throw new Error('Định dạng file không được hỗ trợ');
  }
}

module.exports = { parseFile };

