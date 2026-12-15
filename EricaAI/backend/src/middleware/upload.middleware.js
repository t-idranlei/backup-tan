import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

// Absolute path para hindi naka-depende sa kung saan pinatakbo ang server
export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = [".pdf", ".tif", ".tiff", ".jpg", ".jpeg", ".png"];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ts = Date.now();
    // Palitan ang spaces at commas ng underscore para safe sa URL
    const safe = file.originalname.replace(/[^\w.\-]+/g, "_");
    cb(null, `${ts}__${safe}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ALLOWED.includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : Object.assign(new Error(`Unsupported file type: ${file.originalname}`), { status: 400 }), ok);
  },
});

// MVP scope: max 20 files per upload
export const uploadMany = upload.array("files", 20);
