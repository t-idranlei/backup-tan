import multer from "multer";

export function errorHandler(err, req, res, next) {
  console.error("❌", err.message);
  const status = err instanceof multer.MulterError ? 400 : err.status || 500;
  res.status(status).json({ success: false, error: err.message });
}
