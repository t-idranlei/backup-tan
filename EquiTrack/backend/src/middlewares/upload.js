const multer = require("multer");
const path = require("path");
const fs = require("fs");

const UPLOAD_BASE = path.join(__dirname, "..", "..", "uploads");

// Ensure base folder exists
if (!fs.existsSync(UPLOAD_BASE)) {
  fs.mkdirSync(UPLOAD_BASE, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // req.uploadContext set by controller before multer runs
    const { folderName } = req.uploadContext || {};
    if (!folderName) {
      return cb(new Error("Upload context not set"), null);
    }

    const folderPath = path.join(UPLOAD_BASE, folderName);
    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }
    cb(null, folderPath);
  },
  filename: (req, file, cb) => {
    const { documentCode } = req.uploadContext || {};
    const ext = path.extname(file.originalname).toLowerCase();

    // Instead of timestamp, just use the document code (e.g., tor.pdf)
    // If you want to keep it short but unique per upload, you can use Math.floor(Math.random() * 1000)
    cb(null, `${documentCode}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = [".pdf", ".jpg", ".jpeg", ".png"];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Allowed: PDF, JPG, JPEG, PNG"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
});

module.exports = upload;
