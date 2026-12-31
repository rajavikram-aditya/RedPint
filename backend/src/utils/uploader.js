const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');

// Use /tmp on Vercel (serverless filesystem is read-only outside /tmp)
const uploadsBaseDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'redpint-uploads')
  : path.join(__dirname, '../../uploads');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getMulterUploader(folderName) {
  const targetDir = path.join(uploadsBaseDir, folderName);

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      try {
        ensureDir(targetDir);
        cb(null, targetDir);
      } catch (err) {
        cb(err);
      }
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      cb(null, safeName);
    },
  });

  return multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  });
}

module.exports = { getMulterUploader, uploadsBaseDir };
