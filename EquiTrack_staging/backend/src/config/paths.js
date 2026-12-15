const path = require('path');

// Where CVs and 201 files are stored. On the server this is UPLOAD_DIR from .env,
// a folder OUTSIDE /var/www/html, so Apache can never serve the files directly.
// On a laptop it falls back to backend/uploads.
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));

// The database stores paths as "uploads/<folder>/<file>". These two helpers convert
// between that stored form and the real file on disk.
function toStoredPath(fullPath) {
  return `uploads/${path.relative(UPLOAD_DIR, fullPath).replace(/\\/g, '/')}`;
}

function resolveStoredPath(stored) {
  const rel = String(stored || '').replace(/^\/+/, '').replace(/^uploads\//, '');
  const full = path.resolve(UPLOAD_DIR, rel);
  // Blocks "../" tricks: the file must be inside UPLOAD_DIR.
  return full.startsWith(UPLOAD_DIR + path.sep) ? full : null;
}

module.exports = { UPLOAD_DIR, toStoredPath, resolveStoredPath };