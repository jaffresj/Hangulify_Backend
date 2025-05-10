const multer = require('multer');
const path  = require('path');
const fs    = require('fs');

const tempDir = path.join(__dirname, '../uploads/temp');
fs.mkdirSync(tempDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, tempDir),
  filename:    (req, file, cb) => {
    const name = Date.now() + '-' + file.originalname;
    cb(null, name);
  }
});

module.exports = multer({ storage });
