const JSZip = require('jszip');
const fs = require('fs');
const path = require('path');

// Extract tất cả hình ảnh từ file Word
async function extractImagesFromWord(docxPath, outputDir) {
  try {
    const data = fs.readFileSync(docxPath);
    const zip = await JSZip.loadAsync(data);
    
    const images = [];
    const mediaFolder = 'word/media/';
    
    // Lấy tất cả files trong thư mục media
    const mediaFiles = Object.keys(zip.files).filter(name => name.startsWith(mediaFolder));
    
    for (const fileName of mediaFiles) {
      const file = zip.files[fileName];
      if (!file.dir) {
        const imageData = await file.async('nodebuffer');
        const imageName = path.basename(fileName);
        const outputPath = path.join(outputDir, imageName);
        
        // Lưu hình ảnh ra file
        fs.writeFileSync(outputPath, imageData);
        images.push({
          originalName: fileName,
          savedName: imageName,
          path: outputPath
        });
      }
    }
    
    return images;
  } catch (error) {
    console.error('Lỗi extract hình ảnh:', error);
    return [];
  }
}

// Lấy mapping giữa imageId và file name từ document.xml.rels
async function getImageRelationships(docxPath) {
  try {
    const data = fs.readFileSync(docxPath);
    const zip = await JSZip.loadAsync(data);
    
    const relsXml = await zip.file('word/_rels/document.xml.rels').async('string');
    
    // Parse XML để lấy relationships
    const relationshipRegex = /<Relationship[^>]*Id="([^"]*)"[^>]*Target="([^"]*)"/g;
    const relationships = new Map();
    
    let match;
    while ((match = relationshipRegex.exec(relsXml)) !== null) {
      const id = match[1];
      const target = match[2];
      if (target.includes('media/')) {
        relationships.set(id, target.replace('media/', ''));
      }
    }
    
    return relationships;
  } catch (error) {
    console.error('Lỗi đọc relationships:', error);
    return new Map();
  }
}

module.exports = { extractImagesFromWord, getImageRelationships };

