const multer = require("multer");
const path = require("path");

// CVs for the pool endpoint. Kept in memory because the applicant (and so the
// folder name) may not exist yet when the file arrives; the controller writes
// it to disk once it knows who the applicant is.
const CV_EXTENSIONS = [".pdf", ".doc", ".docx"];
const CV_MAX_BYTES = 10 * 1024 * 1024; // 10 MB, keep in sync with the frontend hint

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: CV_MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (CV_EXTENSIONS.includes(ext)) return cb(null, true);
    cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "cv"));
  },
}).single("cv");

// Turn multer's errors into 400s with a readable message instead of the
// generic 500 from the app-level error handler. Plain JSON requests (no file)
// pass straight through.
function cvUpload(req, res, next) {
  parser(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "CV is too large. The limit is 10 MB." });
    }
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({ error: "CV must be a PDF or Word file (.pdf, .doc, .docx)." });
    }
    return res.status(400).json({ error: err.message });
  });
}

module.exports = { cvUpload, CV_EXTENSIONS, CV_MAX_BYTES };
