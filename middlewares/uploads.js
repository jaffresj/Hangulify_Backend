const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require('uuid');

const MAX_UPLOAD_SIZE = parseInt(process.env.MAX_UPLOAD_SIZE, 10) || 10 * 1024 * 1024; // 10 MB par défaut

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const tempPath = path.join(__dirname, "../uploads/temp");
    fs.mkdirSync(tempPath, { recursive: true });
    cb(null, tempPath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${uuidv4()}${ext}`;
    cb(null, safeName);
  },
});

const ALLOWED_EXT = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.zip', '.doc', '.docx', '.ppt', '.pptx', '.mp4', '.txt'];

const fileFilter = (req, file, cb) => {
  // N'accepter que les fichiers sous des champs nommés comme sections[...][file]
  if (!(file.fieldname.startsWith("sections") && file.fieldname.includes("[file]"))) {
    return cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname), false);
  }

  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXT.includes(ext)) {
    return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname), false);
  }

  return cb(null, true);
};

const upload = multer({ storage, fileFilter, limits: { fileSize: MAX_UPLOAD_SIZE } });

module.exports = upload;
