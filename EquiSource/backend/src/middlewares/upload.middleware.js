const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const response = require('../utils/response');

const BASE_UPLOAD_DIR = path.resolve('uploads');
const MRF_REASON_DIR = path.resolve('uploads/mrf_reasons');
const JD_DIR = path.resolve(process.env.UPLOAD_DIR || 'uploads/job_descriptions');
const JOR_DIR = path.resolve('uploads/job_order_requests');
const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE) || 20 * 1024 * 1024;

[BASE_UPLOAD_DIR, JD_DIR, JOR_DIR, MRF_REASON_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

function makeStorage(destination, prefixFn) {
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, destination),
    filename: (req, file, cb) => {
      const prefix = prefixFn(req);
      const timestamp = Date.now();
      const random = crypto.randomBytes(4).toString('hex');
      // Dynamic extension: kung walang extension, default sa .pdf
      const ext = path.extname(file.originalname) || '.pdf';
      cb(null, `${prefix}-${timestamp}-${random}${ext}`);
    },
  });
}

function pdfFileFilter(req, file, cb) {
  if (file.mimetype === 'application/pdf') {
    return cb(null, true);
  }
  return cb(new Error('Only PDF files are allowed'), false);
}

// Bagong filter para sa MRF reason attachment
function reasonFileFilter(req, file, cb) {
  const allowed = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/msword', // .doc
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  ];
  if (allowed.includes(file.mimetype)) {
    return cb(null, true);
  }
  return cb(new Error('Only PDF, DOC, DOCX, JPG, PNG, or WEBP files are allowed'), false);
}

function wrapUpload(uploadFn) {
  return (req, res, next) => {
    uploadFn(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return response.badRequest(
            res,
            `File too large. Max ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB.`
          );
        }
        return response.badRequest(res, err.message || 'Upload failed');
      }
      return next();
    });
  };
}

const jdStorage = makeStorage(JD_DIR, (req) => {
  const jobId = (req.body.job_id || req.params.jobId || 'unknown')
    .toString()
    .replace(/[^a-zA-Z0-9-_]/g, '_');
  return `jd-${jobId}`;
});

const jorStorage = makeStorage(JOR_DIR, (req) => {
  const mrfId = req.params.id || 'unknown';
  return `mrf-${mrfId}-jor`;
});

// Bagong storage para sa MRF reason
const mrfReasonStorage = makeStorage(MRF_REASON_DIR, (req) => {
  const mrfId = req.params.id || 'new';
  return `mrf-${mrfId}-reason`;
});

const uploadJobDescription = wrapUpload(
  multer({
    storage: jdStorage,
    fileFilter: pdfFileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  }).single('file')
);

const uploadJobOrderRequest = wrapUpload(
  multer({
    storage: jorStorage,
    fileFilter: pdfFileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
  }).single('file')
);

const uploadMrfReason = wrapUpload(
  multer({
    storage: mrfReasonStorage,
    fileFilter: reasonFileFilter,
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: 5, // Limit sa 5 files max
    },
  }).array('reason_attachments', 5)
);

module.exports = {
  uploadJobDescription,
  uploadJobOrderRequest,
  uploadMrfReason,
  UPLOAD_DIR: JD_DIR,
  JOR_DIR,
  MRF_REASON_DIR,
};
