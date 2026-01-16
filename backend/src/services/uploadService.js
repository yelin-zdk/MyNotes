const { cos, cosConfig } = require('../config/cos');
const path = require('path');
const crypto = require('crypto');

class UploadService {
  // Generate unique filename
  generateFileName(originalName) {
    const ext = path.extname(originalName);
    const timestamp = Date.now();
    const randomStr = crypto.randomBytes(8).toString('hex');
    return `${timestamp}-${randomStr}${ext}`;
  }

  // Upload file to COS
  async uploadFile(file, folder = 'attachments') {
    try {
      // Fix Chinese filename encoding issue
      // multer uses latin1 encoding by default, convert to UTF-8
      const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');

      const fileName = this.generateFileName(originalName);
      const key = `${folder}/${fileName}`;

      return new Promise((resolve, reject) => {
        cos.putObject({
          Bucket: cosConfig.Bucket,
          Region: cosConfig.Region,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          ACL: 'public-read'
        }, (err, data) => {
          if (err) {
            reject(err);
          } else {
            const fileUrl = `${cosConfig.BaseUrl}/${key}`;
            resolve({
              fileName,
              fileUrl,
              cosKey: key,
              fileSize: file.size,
              fileType: file.mimetype,
              originalName: originalName
            });
          }
        });
      });
    } catch (error) {
      throw new Error(`Upload failed: ${error.message}`);
    }
  }

  // Delete file from COS
  async deleteFile(cosKey) {
    try {
      return new Promise((resolve, reject) => {
        cos.deleteObject({
          Bucket: cosConfig.Bucket,
          Region: cosConfig.Region,
          Key: cosKey
        }, (err, data) => {
          if (err) {
            reject(err);
          } else {
            resolve(data);
          }
        });
      });
    } catch (error) {
      throw new Error(`Delete failed: ${error.message}`);
    }
  }

  // Upload multiple files
  async uploadMultipleFiles(files, folder = 'attachments') {
    try {
      const uploadPromises = files.map(file => this.uploadFile(file, folder));
      return await Promise.all(uploadPromises);
    } catch (error) {
      throw new Error(`Multiple upload failed: ${error.message}`);
    }
  }
}

module.exports = new UploadService();
